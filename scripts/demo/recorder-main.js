// Dev-only video recorder for feature demos (never packaged: package.json "files" leaves scripts/ out).
// main.js loads this only with --smoke <dir> --demo <script.js> in a source checkout.
// The renderer calls mk.invoke('demo-rec-start', name) and mk.invoke('demo-rec-stop');
// frames are saved as JPEG with their times, then ffmpeg (MK_FFMPEG) makes <dir>/<name>.mp4 at 30 fps.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');

module.exports = function recorder(win, outDir, ipcMain) {
  const W = 1536, H = 864; // 1920 × 1080 on a 125% screen
  win.setContentSize(W, H);
  let rec = null;
  ipcMain.handle('demo-size', () => ({ content: win.getContentSize(), scale: require('electron').screen.getPrimaryDisplay().scaleFactor }));
  ipcMain.handle('demo-rec-start', (_e, name) => {
    const dir = path.join(outDir, String(name).replace(/[^\w.-]/g, '_') + '-frames');
    fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    rec = { name: String(name), dir, frames: [], t0: Date.now(), last: null };
    const wc = win.webContents;
    wc.beginFrameSubscription(false, image => {
      if (!rec) return;
      const f = path.join(rec.dir, String(rec.frames.length).padStart(6, '0') + '.jpg');
      try { fs.writeFileSync(f, image.toJPEG(92)); rec.frames.push({ f, t: Date.now() }); } catch {}
    });
    wc.invalidate();
    return dir;
  });
  // keep the last frame on screen while nothing repaints (the frame stream only fires on paint)
  ipcMain.handle('demo-rec-stop', async (_e, opts = {}) => {
    if (!rec) return null;
    const r = rec; rec = null;
    try { win.webContents.endFrameSubscription(); } catch {}
    const end = Date.now();
    if (!r.frames.length) throw new Error('No frames were recorded.');
    const lines = [];
    r.frames.forEach((x, i) => {
      const next = i + 1 < r.frames.length ? r.frames[i + 1].t : end;
      lines.push(`file '${x.f.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`, `duration ${Math.max(0.001, (next - x.t) / 1000).toFixed(3)}`);
    });
    lines.push(`file '${r.frames[r.frames.length - 1].f.replace(/\\/g, '/')}'`);
    const list = path.join(r.dir, 'list.txt');
    fs.writeFileSync(list, lines.join('\n'));
    const out = path.join(outDir, r.name + '.mp4');
    const ff = process.env.MK_FFMPEG || 'ffmpeg';
    await new Promise((res, rej) => execFile(ff, ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list,
      '-vf', 'fps=30,scale=1920:1080:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-movflags', '+faststart', out],
    { maxBuffer: 1 << 24 }, (e, _o, se) => (e ? rej(new Error(String(se || e.message))) : res())));
    if (!opts.keepFrames) fs.rmSync(r.dir, { recursive: true, force: true });
    return { out, frames: r.frames.length, seconds: (end - r.t0) / 1000 };
  });
  // a still image: the window as it is now, at 1280 × 720, or cropped from the center to w × h (Product Hunt: 1270 × 760)
  ipcMain.handle('demo-still', async (_e, name, o = {}) => {
    let img = await win.webContents.capturePage();
    const w = o.w || 1280, h = o.h || 720;
    const sz = img.getSize(), cw = Math.min(sz.width, Math.round(sz.height * w / h)), ch = Math.round(cw * h / w);
    if (cw !== sz.width || ch !== sz.height) img = img.crop({ x: Math.round((sz.width - cw) / 2), y: Math.round((sz.height - ch) / 2), width: cw, height: ch });
    const file = path.join(outDir, String(name).replace(/[^\w.-]/g, '_') + '.png');
    fs.writeFileSync(file, img.resize({ width: w, height: h, quality: 'best' }).toPNG());
    return file;
  });
  // the window as a picture, for building gallery images in the page
  ipcMain.handle('demo-grab', async () => (await win.webContents.capturePage()).toDataURL());
};
