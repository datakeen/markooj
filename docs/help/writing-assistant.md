# Writing Assistant

The Writing Assistant reads along as you write and points out spelling, grammar, clarity and style problems. Each suggestion says what is wrong, offers a fix and explains the rule. It never changes your text by itself, and every fix can be undone with Ctrl+Z.

Everything runs on your computer. Your text never leaves it.

## Underlines and the pane

As you type, colored lines appear under words and phrases:

- **Red:** correctness (spelling, grammar, punctuation).
- **Blue:** clarity.
- **Green:** engagement.
- **Purple:** delivery (tone and formality).

Click an underlined word to see its card. Open **Review → Writing Assistant** (or click the score on the status bar) to see every suggestion in one pane, grouped by category, with an overall writing score from 0 to 100 and a count for each category.

Each card has:

- **Accept:** use the suggested fix. When there are several, pick one.
- **Dismiss:** hide this one suggestion.
- **Ignore rule:** stop showing this kind of suggestion. Turn it back on under **Ignored** at the bottom of the pane, or in File → Options → Writing.
- **Add to dictionary:** for names and terms that are spelled right.
- **Why?** opens a short explanation with a wrong and a right example.

**Accept all safe fixes** applies every fix that cannot change your meaning, such as a doubled word or "a hour". One Ctrl+Z takes them all back.

What you accept or dismiss stays in the list for this session, in green or gray, with **Undo**. Undo works on its own card at any time, even after you edited other parts of the document. **Hide them** above the list tucks these cards away. **Ignored**, at the bottom of the list, shows the words you chose **Ignore All** for and the rules you turned off, each with a button to check it again.

When the same kind of mistake appears several times, each card words its message a little differently, so the explanations do not read like a broken record. The meaning, the fix and the **Why?** text stay the same, and checking again never changes a message.

### Fixes that can go two ways

Some mistakes can be fixed in two ways that say different things. Then the card shows both, each with a line on what it means, and marks the one that fits the words around it best as **Most likely**. Pick the one you meant. For example, "(just it is there in Adobe Illustrator)" can become "just as it is" (a comparison: "in the same way as") or "it is just" (meaning "simply"). Enter in the pane accepts the most likely one.

Markooj also reads the words around a suggestion before it shows it: "there in Adobe Illustrator" names a place, so it is not changed to "therein"; "therein" is suggested only in "therein lies …".

## Going through suggestions one by one

- **F7** (Review → Spelling & Grammar) steps through suggestions in a dialog, like Word's Editor: Change, Ignore, Ignore All, Add to Dictionary, and Why?
- **Alt+F7** goes to the next underlined word and opens its card, and **Alt+Shift+F7** to the previous one.
- Right-click a red word for spelling suggestions.

## Goals

Click **Review → Goals** to tell Markooj about your writing. Goals change which suggestions you see.

- **Audience:** General, Knowledgeable or Expert.
- **Formality:** Informal, Neutral or Formal. Formal also flags contractions and casual words.
- **Domain:** General, Academic or Business. Academic allows the passive voice and asks you to spell out abbreviations.

## What it checks

### Correctness

| Check | Wrong | Right |
| --- | --- | --- |
| Spelling | We recieved the samples. | We received the samples. |
| US/UK spelling: one style throughout, the one your document's language sets | The colour of the center line (US document) | The color of the center line |
| Wrong preposition | We discussed about the results. | We discussed the results. |
| A or an | It took a hour to run a experiment. | It took an hour to run an experiment. |
| "An" that should be "and" (between describing words) | modern and surprising, an mesmerizing | modern, surprising, and mesmerizing |
| Commonly confused words (affect/effect, then/than, your/you're, lose/loose, principal/principle, complement/compliment, advice/advise) | The new rules will effect everyone. | The new rules will affect everyone. |
| Its or it's | Its clear that the model lost it's accuracy. | It's clear that the model lost its accuracy. |
| Repeated word | The the results were clear. | The results were clear. |
| Grammar and agreement | The results shows a trend. | The results show a trend. |
| Word boundary | We will work out side the lab. | We will work outside the lab. |
| Capitalization | the river rose. i measured it. | The river rose. I measured it. |
| Misheard phrase | For all intensive purposes | For all intents and purposes |
| Wrong word | The new rules will effect everyone. | The new rules will affect everyone. |
| Word choice | I could of gone. | I could have gone. |
| Word order | We only have three samples left only. | We have only three samples left. |
| Nonstandard word | Irregardless of the cost | Regardless of the cost |
| Punctuation | Its a good day. | It's a good day. |
| Formatting | Pages 10 - 20 | Pages 10–20 |
| Regional word | We parked the lorry (US document). | We parked the truck. |
| Typo | teh data | the data |

**Wrong prepositions** get special care, because they are easy to get wrong when your first language uses a different word. Markooj knows over 40 common slips, for example:

- *discuss about* → discuss; *comprise of* → comprise; *different than* → different from
- *married with* → married to; *on 1998* → in 1998; *in Monday* → on Monday
- *emphasize on* → emphasize; *request for* → request; *superior than* → superior to
- *cope up with* → cope with; *return back* → return; *since five years* → for five years
- *explain me* → explain to me; *depends of* → depends on; *according to me* → in my view

**Commonly confused words** are marked only when the words around them leave no doubt. "The new rules will effect everyone" is marked, because "effect" comes after "will" and before a person. "Subtle effects and mouse movement effects" is not, because "effects" is a plural noun there, which is right. The same care applies to then/than, your/you're, lose/loose, principal/principle, complement/compliment and advice/advise.

**"An" or "and"?** When "an" sits between two describing words, as in "black an white" or "modern and surprising, an mesmerizing", the card offers **and** first and **a** second. If you did mean an article, pick **a**.

### Clarity

| Check | Wrong | Right |
| --- | --- | --- |
| Long sentence (over 30 words; change it in Options) | One sentence that runs on through several ideas | Two or three shorter sentences |
| Wordy phrase | In order to reduce costs, we met due to the fact that prices rose. | To reduce costs, we met because prices rose. |
| Passive voice (at most one hint per paragraph) | The report was written by the committee. | The committee wrote the report. |
| Commas between describing words (a style hint) | a beautiful engaging modern and surprising page | a beautiful, engaging, modern, and surprising page |
| Unneeded word | The results are basically really good. | The results are good. |
| Hidden verb | We performed an analysis of the data and made a decision. | We analyzed the data and decided. |
| Absolute adjective | This is a very unique approach. | This is a unique approach. |
| Undefined abbreviation | The SDR was measured at three sites. | The sediment delivery ratio (SDR) was measured at three sites. |
| Inconsistent spelling | Send an e-mail … check your email. | Send an email … check your email. |
| Redundant words | Return back to the start. | Return to the start. |
| Style | In my opinion I think … | I think … |

### Engagement

| Check | Wrong | Right |
| --- | --- | --- |
| Weak phrase | The results were very good and the effect was very big. | The results were excellent and the effect was huge. |
| Overused word | This is an important point. Another important finding is an important trend. | This is an important point. Another key finding is a significant trend. |
| Repeated sentence start | We measured the flow. We dried the samples. We weighed them. | We measured the flow. After drying the samples, we weighed them. |
| Better word | We will try and finish today. | We will try to finish today. |

### Delivery

| Check | Wrong | Right |
| --- | --- | --- |
| Contraction (formal and academic goals only) | The model doesn't converge and it can't be used. | The model does not converge and it cannot be used. |
| Informal word | We got a lot of data and figured out the trend. | We collected substantial data and determined the trend. |
| Too many hedges | This may possibly suggest that the effect might be somewhat larger. | This suggests that the effect may be larger. |
| Sounds unsure | I think the results show a clear trend. | The results show a clear trend. |
| Too many exclamation marks | The test passed!!! | The test passed. |
| Claims more than the evidence (Academic goal) | These results prove that scour obviously depends on the momentum ratio. | These results show that scour depends on the momentum ratio. |
| Two hedges together | Vegetation may possibly reduce the flow velocity. | Vegetation may reduce the flow velocity. |
| Casual words in a paper (Academic goal) | We got more data and looked into the trend. | We obtained more data and investigated the trend. |
| "Although" and "but" together (two ways) | Although the flow was steady, but the bed eroded. | Although the flow was steady, the bed eroded. |
| "Because" and "so" together (two ways) | Because the gauge failed, so we used the backup. | Because the gauge failed, we used the backup. |
| "Each" or "every" with a plural (two ways) | Each samples were dried for a day. | All samples were dried for a day. |
| "Is consist of" (two ways) | The basin is consist of four catchments. | The basin consists of four catchments. |
| "Can able to" (two ways) | The model can able to predict floods. | The model can predict floods. |
| "Researches" (two ways) | Previous researches show the same trend. | Previous studies show the same trend. |
| A missing "as" (two ways) | (just it is there in Adobe Illustrator) | (just as it is in Adobe Illustrator) |
| "The both" | We compared the both methods. | We compared both methods. |

Choose which categories to show in File → Options → Writing → Show suggestions for.

**Fewer false alarms.** The passive-voice hint appears at most once per paragraph. It skips phrases that name a status, such as "is marked as" or "is known as", and time or condition clauses such as "when the file is opened". The comma hint appears only for three or more describing words in a row, and never for words that build on each other, such as "a big old red car". Unit names such as MB and min, and key names such as Ctrl, are not marked.

### Urdu with English words

In text that mixes Urdu and English, the Writing Assistant points out the slips that come with switching between them, each with a one-click fix:

| Check | Wrong | Right |
| --- | --- | --- |
| Space between scripts | Manningکی | Manning کی |
| Urdu full stop | استعمال کی. | استعمال کی۔ |
| Urdu comma and question mark | ہم , وہ — کیا ہے? | ہم، وہ — کیا ہے؟ |
| English article before an Urdu word | یہ the کتاب ہے | یہ کتاب ہے |
| Two kinds of digits in one number | 20۲۵ | 2025 or ۲۰۲۵ |
| Roman Urdu word left in Urdu text (Urdu and Punjabi documents) | یہ ki کتاب | یہ کی کتاب |

These checks need Urdu letters next to the match, so English text is never affected, and they work without a language pack.

### What it skips

Front matter, code, math, web and file addresses, citations, cross-references, comments and hidden notes are never checked. Words in another script than the document's language, such as Urdu words in an English document, are not marked as misspelled.

## Journal check

Before you submit a paper, click **Review → Journal check**. Markooj compares the document with a journal's usual requirements and lists what to look at:

- the length of the title and the abstract, the number of keywords, and the length of the main text (without the abstract, references and statements);
- required sections (for example Data availability or Conflicts of interest) and Highlights (3 to 5 bullet points of at most 85 characters);
- the number of figures and tables, and pictures too small for print at the chosen DPI and column width;
- citations without a reference.

Choose a **Journal type** (typical Elsevier, Springer, IEEE, ASCE or MDPI papers, or General). These are typical numbers, not one journal's rules: check the journal's guide for authors and change the numbers in the table to match it. **Remember for this document** keeps your numbers in the document's front matter. Click a line to go to the place in the text.

## Synonyms and the Thesaurus

- **Double-click** a word, or right-click it and choose **Synonyms**, to see a short list of other words. Click one to put it in place. (Turn the double-click list off in Options → Writing.)
- **Shift+F7** opens the Thesaurus pane: synonyms and antonyms of the selected word, grouped by meaning.

The thesaurus is WordNet 3.1 from Princeton University, stored inside Markooj, with about 19,500 English words.

## Word completion

Turn on **Suggest words as I type** in File → Options → Writing (or Review → Suggest words). After three letters, Markooj shows the rest of a likely word in gray. Press **Tab** or the **Right arrow** to accept it, or keep typing. Esc hides it. It is off by default.

## Language

English (US) and English (UK) are built in. The document's language comes from `lang:` in its front matter, or from the language on the status bar; new documents use the default in File → Options → Language. Urdu, Arabic, Persian and Punjabi (Shahmukhi) checks come with language packs. See [Languages and right-to-left text](languages-and-rtl.md).

## Spelling suggestions

Suggestions are ranked so that the word you most likely meant comes first: "calander" gives **calendar** before colander, "coreection" gives **correction**, and "syncrounus" gives **synchronous**. Markooj weighs the slips people really make (two letters swapped, a double letter missed, one vowel for another, a neighboring key), how the word sounds, and how common each word is. A word with an ending is corrected through its stem, so "monotonusity" offers monotony and monotonousness.

## Wording Well

**Review → Wording Well** opens phrases for every part of a research paper in the Writing Assistant pane. Each phrase is a template: the parts in [brackets] are for your own words, and every phrase has an example from water engineering. The phrases are written for Markooj and free to use in your work.

- **For this spot:** phrases for the part of the paper the cursor is in (Markooj reads the heading above it: Introduction, Methods, Results, Discussion, Conclusions …) and for the words of your current sentence. Move the cursor and the list follows.
- **Browse:** every part of a paper (abstract, introduction, literature, methods, results, discussion, conclusion, acknowledgments) and every general purpose (being cautious, comparing, explaining causes, giving examples, defining terms, describing trends and quantities, transitions, clarifying a thought, introducing an equation, uncertainty …).
- **Search:** type a purpose, such as *gap*, *aim*, *limitation*, *increase*, *however* or *future work*.
- **Insert:** click a phrase (or press Enter on it). It goes where your cursor is, and its first [placeholder] is selected, so you can type over it.
- **Other ways (Review → Other ways):** other wordings for the sentence the cursor is in, such as "This study aims to" → "The aim of this study is to", and a ladder from strong to cautious for words like *proves → demonstrates → shows → indicates → suggests*, so a claim matches its evidence. Click one to change the sentence.
- **My phrases:** select a sentence you like in your own writing and choose **Save phrase**. Replace its details with [brackets] to make it a template.
- **With the Writing Assistant:** "For this spot" and "Other ways" list the Writing Assistant's notes on the sentence the cursor is in, with their fixes, so you can fix and rephrase in one place. A suggestion card about tone or wording (for example "Claims more than the evidence" or a wordy phrase) has an **Other ways** button that opens the phrases on that sentence.

Wording Well is an add-in that comes with Markooj: turn it off in **File → Add-ins** if you do not need it.

## US and UK English

**Review → US ⇄ UK** converts the document, or only the selection, between US and UK English (also: right-click a selection → **Convert the selection to UK English…**, or the commands **Convert to UK English** and **Convert to US English**). The pane lists every word that would change, how often, and why, for example *color → colour* ("UK English keeps the u in -our words") or *sulfur → sulphur* ("UK English traditionally writes ph … chemistry uses sulfur everywhere"). Click **Accept** on a card to change that word everywhere, or **Convert to UK English** (or US) to change every ticked card at once. Changed cards stay in the list, in green, with **Undo**: each one can be undone on its own at any time. The top of the pane stays in place while the list scrolls.

Three tabs sort the cards: **To review**, **Changed** (with **Undo all**, **Copy the list** and **Open the list as a document**) and **Kept** (the words you never want changed and your own rules, each with a button to take it back). Keys: ↑↓ move between cards, Enter accepts (or undoes), Space ticks, Delete keeps the word as it is.

- **How it decides:** spelling rules (-or/-our, -er/-re, -ize/-ise, -yze/-yse, travelled/traveled, fulfil/fulfill, -ogue/-og, -ence/-ense, ae/oe as in anaemia) suggest a spelling, and the target dictionary must know it. A word changes only when the target dictionary does not know it, so words that both varieties share stay: *meter*, *parameter*, *humorous*, *size*. Fixed pairs cover the rest (gray/grey, aluminum/aluminium, judgment/judgement, learnt/learned, whilst/while …).
- **Careful by default:** names (a capital in mid-sentence, such as *World Health Organization*; capitals in headings and contents lists do not count, and a word the text also uses in lower case is treated as an ordinary word), quotations and the reference list are listed but not ticked. Words whose spelling depends on the meaning (*program/programme*, *license/licence*, *practice/practise*) and everyday words (*apartment → flat*, *elevator → lift*) are offered but not ticked. Code, math, links, citations and front matter are never changed.
- **-ise or -ize:** UK English usually writes *organise*; Oxford spelling keeps *organize*. Untick **Write -ise** to keep -ize.
- **It learns:** **Never change** keeps a word as it is; **Edit** lets you write the new word yourself and keeps it as your rule. Both apply next time. The card of a kept word stays, with **Undo**, and the **Kept** tab lists every kept word and rule.
- After converting, **Check spelling in English (UK) from now on** sets the document's proofing language to match.

US ⇄ UK English is an add-in that comes with Markooj: turn it off in **File → Add-ins** if you do not need it.

## Technical terms and place names

Spelling accepts several hundred technical words and place names that general dictionaries miss:

- **Hydraulics, hydropower, river engineering and fluid mechanics:** penstock, feedwater, tailrace, headrace, spillway, cofferdam, riprap, hydrograph, hyetograph, thermohydraulic, Manning, Reynolds, Froude and many more.
- **Engineering software and units:** Simulink, Fluent, Abaqus and similar names, and units such as cumec and cusec. All-capital names such as ANSYS, MATLAB, HEC-RAS and QGIS are never marked, and Markooj does not ask you to spell them out.
- **Places:** US states and well-known US places (San Onofre, for example), the countries and major cities of the world, and the provinces, regions, cities, rivers, dams and barrages of Pakistan (Khyber Pakhtunkhwa, Gilgit-Baltistan, Azad Kashmir, Rawalpindi, Faisalabad, Sukkur, Wah, Taxila, Mangla, Tarbela and more).

- **Academic and research words:** funder, preprint, reproducibility, parameterization, benchmarking, georeferenced, spatiotemporal, upscaling, stakeholder, policymaker and several hundred more, with their plurals and verb forms.
- **Other real English words** that the main dictionary lacks: about 23,000 words from WordNet, Princeton's English dictionary (no names or abbreviations).
- **Words of language and research methods:** exemplificatory, phraseological, collocational, multiword, subscale, endnote, intertextuality, Likert, in vitro and more.
- **Personal names:** about 2,600 given and family names, with the Pakistani, Arab and Iranian names and their usual English spellings side by side (Ahmed and Ahmad; Muhammad, Mohammad and Mohammed; Hussain and Hussein; Hossein), and common South Asian, Turkish, Chinese, Japanese, African and European names. Author names in citations are never marked, even names the list does not have: "Bilal et al.", "Bilal (2021)", "(Bilal, 2021)", "Ahmed and Khan (2020)". The authors in the document's front matter (`author:`) are known words in that document.
- **Spellings of one variety:** British forms the UK dictionary lacks (generalisability, anonymised, focussed, misspelt …) count as right only when the document is checked in English (UK), and are still marked in English (US).

Names keep their capital letter: "Lahore" is accepted and "lahore" is marked, as in any dictionary. The list is on by default. To check these words like any other, turn off **Accept technical terms and place names** in File → Options → Writing, on Review → Proofing (**Technical terms**), or with the command of the same name (Alt+Q).

## Your dictionary

Words you add are kept in your dictionary and used in every document. **Review → My dictionary** shows, adds and removes them.

## Turning it off

- **Review → Check writing as you type** turns the colored lines on and off.
- **Review → Check spelling as you type** does the same for the red spelling lines.

## Where the checks come from

Grammar comes from [Harper](https://github.com/Automattic/harper) (Apache-2.0), which runs inside Markooj. Spelling uses Hunspell dictionaries from SCOWL through nspell; suggestions are ranked with word frequencies taken from WordNet (Princeton University). The technical terms and place names were listed for Markooj. The other rules were written for Markooj, with researchers and people writing in their second language in mind.
