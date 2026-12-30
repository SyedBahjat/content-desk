# AI build log

By Syed. Live tool: https://content-desk-puce.vercel.app

## Tools I used
- **Claude Code (Claude Opus 5.6):** research, guardrails and testing
- **FreeAI (free AI models):** writes the posts inside the tool
- **Next.js and Vercel:** the website and hosting

## How I built it
**1. Research.** I started with autoscale.ventures, but found no blog or articles there. I used AI to double-check: it tried the likely pages, such as /blog and /case-studies, and all of them returned "not found". It also helped me find where the content really is: brand sites such as VinAudit and SquidProxies.

**2. Confirming the source.** I asked the team instead of assuming. Eugene confirmed the SquidProxies blog, so all the sample articles in the tool come from SquidProxies.

**3. The plan.** I have no access to internal systems, so the tool uses public pages only. You paste a link, it scrapes the article and its main image, and FreeAI turns the text into a LinkedIn post, an email newsletter and ads for Google and LinkedIn. You can also write your own text and add an image, or add points the AI missed.

**4. The voice.** With AI, I read 25 recent public posts on the AutoScale, SquidProxies and VinAudit LinkedIn pages. They sound different, so the tool has two voices: AutoScale, also used for VinAudit, and SquidProxies.

**5. Guardrails.** I used Claude Code to build checks that keep the free model on topic. The model may only use facts from the article or points the marketer adds, must copy the sentence behind each claim, and must follow the voice rules. Ordinary code then checks those quotes and numbers against the article, and marks the marketer's own points separately.

**6. Testing.** Free models are not always good writers, so I used Claude Code to run the tool on five real articles and compare the results with the source. I also used the live site myself, and found and fixed a layout bug that left a large blank space under the page.

## Key prompts
- **Research:** *"does autoscale have blog? or not?"*
- **Facts, inside the tool:** *"The article is the only source of facts. Every number, name, comparison and product claim must be stated in it."*
- **Proof, inside the tool:** *"Each needs an exact quote from the article: code will compare it character by character and discard any that were reworded."*
- **Quality, inside the tool:** *"Make one argument, not a summary: choose the approved points that serve it and leave out the rest."*

## Where AI helped
- Checking several websites quickly and confirming what was really there
- Doing automated tests and quick changes
- Reviewing its own work: a separate AI review found 10 problems, including false claims that could slip past the first fact check. All were fixed.

## Where AI got in the way
- **The first free model never answered.** It timed out after 75 seconds. I tested all eight free models, chose the best one, and added three fallbacks in case it fails.
- **The first posts were hard to read.** They were accurate but packed in every fact, so I rewrote the prompts.
- **It gave me a dead link.** A case study it recommended from search results no longer existed.
- **AI can still make things up.** The tool flags numbers and quotes that are not in the article, and lists sentences it can't match, so a person can check them before publishing.

## What can be improved
- **Approve and post with one button.** With access to the LinkedIn, email and ads APIs, the marketer could approve a post, or edit it first, and publish it from the tool.
- **CRM.** Approved posts could be saved to AutoScale's CRM with their article and campaign, so the team can see which ones bring in leads.
- **Golden data set.** The AI's drafts could be saved next to the versions marketers approved, so the AI learns what the team likes.
- **New images.** The tool now uses the article's own image. It could also create one when the article has none.
- **Full automation.** Once the posts are good enough that marketers rarely change them, a scheduler could find each new article, create the posts and publish them at a set time.
