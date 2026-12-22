// LOCKqz API (Cloudflare Pages Function). Bindings: env.DB (D1), env.TEACHER_KEY (admin key).
// Routes are under /api/*.  Teachers sign up / log in with email + password; each sees only
// their own quizzes, courses, students and activity. The TEACHER_KEY is the admin master key
// (sees everything, can reset a teacher's password). Device endpoints (/report, /password, /install)
// are authenticated with per-device keys; see "Device authentication" below.
const AI_DOMAINS = [
  "openai.com","chatgpt.com","chat.openai.com","oaistatic.com","oaiusercontent.com","cdn.oaistatic.com","platform.openai.com","sora.com",
  "sora.chatgpt.com","auth.openai.com","anthropic.com","claude.ai","claude.com","console.anthropic.com","gemini.google.com",
  "bard.google.com","aistudio.google.com","makersuite.google.com","generativelanguage.googleapis.com","notebooklm.google.com",
  "notebooklm.google","gemini.google","labs.google","learning.google.com","jules.google","jules.google.com","google.com/ai",
  "google.com/aimode","copilot.microsoft.com","copilot.cloud.microsoft","m365.cloud.microsoft/chat","m365copilot.com","bing.com/chat",
  "sydney.bing.com","edgeservices.bing.com","perplexity.ai","perplexity.com","pplx.ai","labs.perplexity.ai","grok.com","x.ai","grok.x.com",
  "x.com/i/grok","console.x.ai","deepseek.com","chat.deepseek.com","platform.deepseek.com","mistral.ai","chat.mistral.ai",
  "console.mistral.ai","meta.ai","qwen.ai","chat.qwen.ai","tongyi.aliyun.com","qianwen.com","tongyi.com","dashscope.aliyuncs.com",
  "dashscope-intl.aliyuncs.com","kimi.com","kimi.moonshot.cn","moonshot.cn","kimi.ai","moonshot.ai","api.moonshot.ai",
  "platform.moonshot.ai","z.ai","chat.z.ai","api.z.ai","chatglm.cn","bigmodel.cn","poe.com","character.ai","beta.character.ai","you.com",
  "phind.com","duck.ai","huggingface.co/chat","hf.co/chat","chat.lmsys.org","lmarena.ai","groq.com","chatbot.so","cluely.com","pi.ai",
  "inflection.ai","venice.ai","together.ai","api.together.xyz","chat.reka.ai","reka.ai","cohere.com","coral.cohere.com","jasper.ai",
  "writesonic.com","chatsonic.com","copy.ai","quillbot.com","deepai.org","forefront.ai","theb.ai","yiyan.baidu.com","doubao.com","spark.ai",
  "xinghuo.xfyun.cn","grammarly.com","app.grammarly.com","capi.grammarly.com","auth.grammarly.com","go.superhuman.com","jenni.ai","rytr.me",
  "wordtune.com","hix.ai","smodin.io","paperpal.com","undetectable.ai","stealthgpt.ai","humanizeai.pro","gauthmath.com","questionai.com",
  "studyx.ai","brainly.com","solvely.ai","julius.ai","iask.ai","mathgptpro.com","mathos.ai","caktus.ai","studyfetch.com","khanmigo.ai",
  "symbolab.com","mathway.com","photomath.com","chegg.com","coursehero.com","genspark.ai","felo.ai","andisearch.com","komo.ai",
  "consensus.app","elicit.com","scispace.com","chatpdf.com","manus.im","flowith.io","liner.com","getliner.com","t3.chat","typingmind.com",
  "chathub.gg","mammouth.ai","lumo.proton.me","janitorai.com","talkie-ai.com","yuanbao.tencent.com","hunyuan.tencent.com","dola.com",
  "cici.com","ciciai.com","coze.com","coze.cn","hailuoai.com","minimaxi.com","minimax.io","agent.minimax.io","yuewen.cn","stepfun.com",
  "metaso.cn","tiangong.cn","ying.baichuan-ai.com","chat.sensetime.com","wrtn.ai","giga.chat","sider.ai","api1.sider.ai","api2.sider.ai",
  "api3.sider.ai","monica.im","api.monica.im","maxai.me","api.maxai.me","app.maxai.me","getmerlin.in","arcane.getmerlin.in",
  "api.getmerlin.in","uam.getmerlin.in","harpa.ai","api.harpa.ai","aria.opera.com","github.com/copilot","api.githubcopilot.com",
  "api.individual.githubcopilot.com","api.business.githubcopilot.com","api.enterprise.githubcopilot.com","githubcopilot.com",
  "copilot-proxy.githubusercontent.com","cursor.com","cursor.sh","api2.cursor.sh","api3.cursor.sh","api4.cursor.sh","repo42.cursor.sh",
  "us-only.gcpp.cursor.sh","windsurf.com","codeium.com","server.codeium.com","api.jetbrains.ai","antigravity.google","kiro.dev","trae.ai",
  "v0.dev","v0.app","bolt.new","lovable.dev","cloudcode-pa.googleapis.com","api.openai.com","api.anthropic.com","api.perplexity.ai",
  "api.mistral.ai","api.groq.com","api.x.ai","api.deepseek.com","api.cohere.ai","openrouter.ai","api.openrouter.ai","fireworks.ai",
  "api.fireworks.ai","deepinfra.com","api.deepinfra.com","cerebras.ai","api.cerebras.ai","cloud.sambanova.ai","api.sambanova.ai",
  "hyperbolic.xyz","api.hyperbolic.xyz","novita.ai","api.novita.ai","replicate.com","api.replicate.com","router.huggingface.co",
  "api.ai21.com","studio.ai21.com","ollama.com","ollama.ai","lmstudio.ai","gpt4all.io","jan.ai","msty.app","chat.webllm.ai","webllm.mlc.ai",
  "remotedesktop.google.com","remotedesktop-pa.googleapis.com","web.teamviewer.com","my.anydesk.com","web.parsec.app","api.sec-tunnel.com",
  "mask.icloud.com","mask-h2.icloud.com","cloudflare-dns.com","chrome.cloudflare-dns.com","mozilla.cloudflare-dns.com","dns.google",
  "dns.google.com","dns.quad9.net","doh.opendns.com","dns.nextdns.io","firefox.dns.nextdns.io","chromium.dns.nextdns.io","doh.xfinity.com",
  "private.canadianshield.cira.ca","wikimedia-dns.org","dns.adguard-dns.com","doh.mullvad.net","freedns.controld.com","dns.alidns.com",
  "doh.pub","appsgenaiserver-pa.clients6.google.com","appsgenaiserver-pa.googleapis.com","chat.learnwise.ai","learnwise.ai",
  "lti.learnwise.ai","app.learnwise.ai","api.learnwise.ai","widget.learnwise.ai","cdn.learnwise.ai","eu.learnwise.ai","us.learnwise.ai",
  "forethought.ai","solve-widget.forethought.ai","api.forethought.ai","solve.forethought.ai","blackbox.ai","www.blackbox.ai","hf.space",
  "translate.goog","lens.google.com","abacus.ai","chatllm.abacus.ai","anakin.ai","notegpt.io","perchance.org/ai-chat","augloop.office.com",
  "bing.com/copilotsearch","duckduckgo.com/aichat","kagi.com/assistant","ai-chat.bsg.brave.com","llm.zed.dev","cloud.zed.dev","tabnine.com",
  "supermaven.com","grazie.ai","grazie.aws.intellij.net","codewhisperer.us-east-1.amazonaws.com","q.us-east-1.amazonaws.com",
  "openai.azure.com","services.ai.azure.com","aiplatform.googleapis.com","bedrock-runtime.us-east-1.amazonaws.com",
  "bedrock-runtime.us-west-2.amazonaws.com","api-inference.huggingface.co","llama-api.com","api.lepton.ai","siliconflow.cn",
  "siliconflow.com","ark.cn-beijing.volces.com","proxy.runpod.net","modal.run","baseten.co","api.studio.nebius.com","inference.friendli.ai",
  "backend.raycast.com","replika.com","qwenlm.ai","askyourpdf.com","humata.ai","pdf.ai","bartleby.com","numerade.com","socratic.org",
  "wolframalpha.com","deepl.com/write","writer.com","sudowrite.com","textcortex.com","humbot.ai","bypassgpt.ai","gptinf.com","netus.ai",
  "base44.com","emergent.sh","same.new","create.xyz","a0.dev","rork.com","tempolabs.ai","databutton.com","softgen.ai","wiseone.io",
  "compose.ai","tinamind.com","smartsolve.ai","app.smartsolve.ai","homeworkify.st","quizard.ai","quizgecko.com","cymath.com",
  "mathsolver.microsoft.com","cameramath.com","mathgpt.ai","mathful.com","turbolearn.ai","mindgrasp.ai","coconote.app","scholarcy.com",
  "explainpaper.com","gizmo.ai","replit.com","sourcegraph.com","devin.ai","app.devin.ai","augmentcode.com","app.augmentcode.com","qodo.ai",
  "app.qodo.ai","bito.ai","app.warp.dev","continue.dev","api.continue.dev","trypear.ai","codegpt.co","app.codegpt.co","firebase.studio",
  "studio.firebase.google.com","idx.google.com","opal.withgoogle.com","stitch.withgoogle.com","chat.com","ai.azure.com","oai.azure.com",
  "copilotstudio.microsoft.com","nova.amazon.com","ernie.baidu.com","chat.baidu.com","alice.yandex.ru","clova-x.naver.com","kilocode.ai",
  "api.kilocode.ai","requesty.ai","glama.ai","nano-gpt.com","portkey.ai","api.portkey.ai","chutes.ai","featherless.ai","api.featherless.ai",
  "lambda.ai","api.lambda.ai","exa.ai","morphic.sh","languagetool.org","prowritingaid.com","hemingwayapp.com","wordvice.ai",
  "paraphrasingtool.ai","editpad.org","essaygenius.ai","myessaywriter.ai","essaywriter.ai","perfectessaywriter.ai","textero.ai",
  "samwell.ai","yomu.ai","writefull.com","trinka.ai","walterwrites.ai","phrasly.ai","ryne.ai","twixify.com","aihumanizer.com",
  "humanizeai.io","chatgot.io","chatbotapp.ai","aichatting.net","talkai.info","gptgo.ai","chatgptfree.ai","writingmate.ai","copilot.live",
  "examclutch.com","getquizsolve.com","cheatly.vercel.app","quizsolve.vercel.app","quizsolver.ai","getanswerlyai.com","quizace.ai",
  "answerai.pro","upstudy.ai","edubrain.ai","studymonkey.ai","nerdai.app","youlearn.ai","paperguide.ai","chatdoc.com","finalroundai.com",
  "lockedinai.com","interviewcoder.co","vervecopilot.com","interviewsolver.com","ultracode.ai","parakeet-ai.com","beyz.ai","app.beyz.ai",
  "fellou.ai","browseros.com","operaneon.com","sigmabrowser.com","strawberrybrowser.com","alexa.com","chat.olakrutrim.com","olakrutrim.com",
  "longcat.chat","skywork.ai","heyalice.app","nomi.ai","kindroid.ai","hyperwriteai.com","linguix.com","paraphraser.io","prepostseo.com",
  "scribbr.com/paraphrasing-tool","ahrefs.com/writing-tools","grubby.ai","bypass.hix.ai","rephrasy.ai","hastewire.com","humanizerpro.ai",
  "aiseo.ai","writehuman.ai","humanize.io","stealthwriter.ai","naturalwrite.com","cline.bot","api.cline.bot","opencode.ai","ampcode.com",
  "factory.ai","app.factory.ai","blink.new","integrate.api.nvidia.com","build.nvidia.com","ai-gateway.vercel.sh","api.inference.net",
  "us.api.inference.net","api.parasail.io","zenmux.ai","api.302.ai","api.aimlapi.com","aimlapi.com","api.synthetic.new",
  "inference.poolside.ai","api.minimax.io","api.moonshot.cn","open.bigmodel.cn","api.stepfun.com","api.stepfun.ai","api.xiaomimimo.com",
  "api.longcat.chat","api.kimi.com","token.sensenova.cn","api.siliconflow.cn","us-central1-aiplatform.googleapis.com",
  "us-east1-aiplatform.googleapis.com","us-east4-aiplatform.googleapis.com","us-east5-aiplatform.googleapis.com",
  "us-west1-aiplatform.googleapis.com","us-west4-aiplatform.googleapis.com","us-south1-aiplatform.googleapis.com",
  "northamerica-northeast1-aiplatform.googleapis.com","europe-west1-aiplatform.googleapis.com","europe-west4-aiplatform.googleapis.com",
  "aiplatform.us.rep.googleapis.com","aiplatform.eu.rep.googleapis.com","bedrock-runtime.us-east-2.amazonaws.com",
  "bedrock-runtime.ca-central-1.amazonaws.com","bedrock-runtime.eu-central-1.amazonaws.com","bedrock-runtime.eu-west-1.amazonaws.com",
  "bedrock-runtime.eu-west-2.amazonaws.com","bedrock-runtime.ap-northeast-1.amazonaws.com","bedrock-runtime.ap-southeast-2.amazonaws.com",
  "senseicore.adobe.io","senseicore-ue1.adobe.io","dc-genai-access-provisioning-api.adobe.io","dc-genai-persistence.adobe.io",
  "dc-genai-content-platform.adobe.io","notion.so","www.notion.so","notion.com","www.notion.com","notion.site","api.notion.com",
  "msgstore.www.notion.so","exp.notion.so","file.notion.so","mail.notion.so","calendar.notion.so","canva.com","www.canva.com",
  "static.canva.com","canva.cn","quizlet.com","www.quizlet.com","assets.quizlet.com","api.quizlet.com","slack.com","app.slack.com",
  "edgeapi.slack.com","wss-primary.slack.com","wss-backup.slack.com","slack-edge.com","a.slack-edge.com","slack-msgs.com","files.slack.com",
  "evernote.com","www.evernote.com","update.evernote.com","goodnotes.com","www.goodnotes.com","web.goodnotes.com","whatsapp.com",
  "www.whatsapp.com","web.whatsapp.com","telegram.org","web.telegram.org","discord.com","discordapp.com","messenger.com",
  "www.messenger.com","alexa.amazon.com","muse.ai","chaton.ai","polybuzz.ai","diabrowser.com","ai.com","ai.studio","free.ai","shapes.inc",
  "prism.app","zerogpt.com","gamma.app","math-gpt.org","coursology.com","studyable.app","thetawise.ai","scholarly.so","pengi.ai",
  "knowt.com/ai-answer-generator","oboe.fyi","magicschool.ai","openevidence.com","scite.ai","quizsolverai.com","quizmate.io",
  "quizwizard.app","eduboost.io","edusolver.io","getquibble.com","us-central1-quibble-1.cloudfunctions.net","testwhiz.co","api.isloq.com",
  "admin.iexamr.siloq.com","api.thisishuxaifa.workers.dev","justdone.com","aithor.com","cleverhumanizer.ai","aihumanizer.net",
  "scribbr.com/humanize-ai","indus.sarvam.ai","euria.infomaniak.com","greenpt.com","camocopy.com","xprivo.com","chat.inceptionlabs.ai",
  "inceptionlabs.ai","chat.nousresearch.com","ima.qq.com","quark.cn","n.cn","ai-hay.vn","adot.ai","tabbit.com","neobrowser.ai",
  "sigmaos.com","composite.com","models.github.ai","bedrock-mantle.us-east-1.api.aws","bedrock-mantle.us-east-2.api.aws",
  "bedrock-mantle.us-west-2.api.aws","bedrock-mantle.eu-central-1.api.aws","api-inference.modelscope.cn","qianfan.baidubce.com","puter.com",
  "pollinations.ai","base44.app","labs.google.com","khanacademy.org/khan-labs","merlin.foyer.work","playground.allenai.org",
  "chat.chatbot.app","lmsys.org","wenxiaobai.com","chat.360.com","tutorai.me","answerthis.io","studocu.com","knowunity.com","instagram.com",
  "www.instagram.com","i.instagram.com","web.snapchat.com","snapchat.com/web","facebook.com","www.facebook.com","m.facebook.com",
  "youtube.com/watch","youtube.com/results","youtube.com/shorts","youtube.com/feed","youtube.com/channel",
  "youtube.com/playlist","youtube.com/live","youtube.com/c/","youtube.com/user","m.youtube.com","music.youtube.com",
  "colab.research.google.com","colab.google","reddit.com/answers",
  "transcript.study","answer.ai","cramly.ai","studdy.ai","tutoreva.com","snapxam.com","apexvision.ai","scholarbot.ai","unriddle.ai",
  "tutorly.ai","studentai.app","inkey.ai","getconch.ai","writeless.ai","kunduz.com","aimath.com","scira.ai","devv.ai","thinkany.ai",
  "hika.fyi","toolbaz.com","chatboxai.app","web.chatboxai.app","lambda.chat","dify.ai","cloud.dify.ai","udify.app",
  "myninja.ai","ninjachat.ai","magai.co","galaxy.ai","nat.dev","typeset.io","sharly.ai","docanalyzer.ai","taskade.com","crushon.ai",
  "spicychat.ai","chub.ai","heypi.com","mapify.so","nami.so","zhipuai.cn",
  "manus.ai","ai21.com","sambanova.ai","baichuan-ai.com","lingyiwanwu.com","partyrock.aws","flowgpt.com","textsynth.com","perchance.org","heck.ai",
  "hotbot.com","ithy.com","easy-peasy.ai","chat01.ai","luzia.com","fiscal.ai","finchat.io","fintool.com","rogo.ai","hebbia.com","hebbia.ai",
  "formulabot.com","excelformulabot.com","gptexcel.uk","sheetai.app","ajelix.com","numerous.ai","tryshortcut.ai","shortcut.ai","endex.ai","lindy.ai",
  "relevanceai.com","botpress.com","mem.ai","gauth.com","answersai.com","leetcodewizard.io","studio.nebius.com",
  "croxyproxy.com","croxy.network","croxyproxy.rocks","proxysite.com","kproxy.com","proxyium.com","4everproxy.com","hidester.com","blockaway.net","proxyorb.com","plainproxies.com","vpnbook.com","hide.me","shell.cloud.google.com","ssh.cloud.google.com","ide.cloud.google.com","console.cloud.google.com","github.dev","gitpod.io","codesandbox.io","csb.app","stackblitz.com","kaggle.com","deepnote.com","lightning.ai","mybinder.org","studiolab.sagemaker.aws","shell.azure.com","portal.azure.com","console.aws.amazon.com","windows365.microsoft.com","windows.cloud.microsoft","clients.amazonworkspaces.com","devtunnels.ms","gradio.live","val.run","val.town","streamlit.app","ai.cloudflare.com","playground.ai.cloudflare.com","gateway.ai.cloudflare.com","api.cloudflare.com","dash.cloudflare.com","chatbase.co","www.chatbase.co","docsbot.ai","chatling.ai","voiceflow.com","creator.voiceflow.com","general-runtime.voiceflow.com","stack-ai.com","www.stack-ai.com","mindstudio.ai","app.mindstudio.ai","agent.ai","gumloop.com","typebot.co","typebot.io","landbot.io","zapier.app","chatbots.zapier.com","agents.zapier.com","app.n8n.cloud","customgpt.ai","app.customgpt.ai","botsonic.com","elevenlabs.io","11.ai","question.ai","www.question.ai",
  "arena.ai","ppq.ai","nanogpt.com","librechat.ai","kluster.ai","globe.engineer","hark.com","hume.ai","sesame.com","thea.study","scholar.0xpi.com","hkchat.app","hkchat.hk","hkgai.net","kortix.com","kortix.ai","suna.so","atoms.dev","mgx.dev","marscode.com","lingma.aliyun.com","qoder.com","codebuddy.ai","roomote.dev","orchids.app","tempo.new","heyboss.ai","heyboss.xyz","macaly.com","capacity.so","affine.pro","otter.ai","fireflies.ai","rows.com","napkin.ai","beautiful.ai",
  "subcue.ai","accounts.subcue.ai","ctrlpotato.com","clapassist.com","offerinai.com","lastroundai.com","app.lastroundai.com","linkjob.ai","craqly.com","sigmeet.ai","aissence.ai","camcue.app","ghostpilotai.com","pluely.com","wittro.com","api.minimax.chat","api.hunyuan.cloud.tencent.com","upstage.ai","api.upstage.ai","friendli.ai","api.friendli.ai","api.studio.nebius.ai","api.chatanywhere.tech","api.chatanywhere.org",
  "unstuckstudy.com","askcodi.com","monic.ai","revisely.com","docalysis.com","elicit.org","chatthing.ai",
  "wisprflow.ai","api.wisprflow.ai","api-east.wisprflow.ai","wisprflow.com","openwhispr.com","api.openwhispr.com","superwhisper.com","granola.ai","api.granola.ai","app.granola.ai","public-api.granola.ai","limitless.ai","api.limitless.ai","app.limitless.ai","rewind.ai","lobehub.com","lobechat.com",
  "withaqua.com","aquavoice.com","willowvoice.com","spokenly.app","tryvoiceink.com","monologue.to","bossai.tech",
  "dash.ai","www.dash.ai","dash.dropbox.com","ai.foxit.com","ai-assistant.foxit.com","anaconda.com","anaconda.cloud","auth.anaconda.cloud",
  "nb.anaconda.cloud","mathworks.com/matlabcentral/playground","us-south.ml.cloud.ibm.com","eu-de.ml.cloud.ibm.com","eu-gb.ml.cloud.ibm.com",
  "jp-tok.ml.cloud.ibm.com","au-syd.ml.cloud.ibm.com","ca-tor.ml.cloud.ibm.com","dataplatform.cloud.ibm.com","eu-de.dataplatform.cloud.ibm.com",
  "eu-gb.dataplatform.cloud.ibm.com","jp-tok.dataplatform.cloud.ibm.com","au-syd.dataplatform.cloud.ibm.com","ca-tor.dataplatform.cloud.ibm.com"
];
// Additions to the apps' own never-close list: during a quiz the apps close any program that hides its windows from
// screen capture, except Apple's and Windows' own code and the programs people need beside a quiz (their KEEP_APPS).
// An entry here (a program name, or "id:" + the start of a Mac bundle id) reaches every computer within 12 hours,
// so an app closed by mistake is fixed without an app update. Plain JSON (deploy.sh puts it in blocklist.json).
const KEEP_APPS = [];

const now = () => new Date().toISOString();
// "Today" in America/Los_Angeles as YYYY-MM-DD, so a professor stays active through the end of their
// paid date in Pacific time (not 5pm Pacific, which UTC-midnight would give).
// DST-correct (Intl, America/Los_Angeles); the fixed UTC-8 fallback only runs if Intl has no tz data.
const LA_FMT = (() => { try { return new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }); } catch { return null; } })();
const laToday = () => {
  if (LA_FMT) { const p = {}; for (const x of LA_FMT.formatToParts(new Date(Date.now()))) p[x.type] = x.value; if (p.year && p.month && p.day) return `${p.year}-${p.month}-${p.day}`; }
  return new Date(Date.now() - 8*3600000).toISOString().slice(0,10);
};
// The Pacific date (YYYY-MM-DD) of a moment given as ISO text or ms; null when it is not a date.
const laDayOf = t => { const ms = typeof t === "number" ? t : Date.parse(String(t || "")); if (isNaN(ms)) return null;
  if (LA_FMT) { const p = {}; for (const x of LA_FMT.formatToParts(new Date(ms))) p[x.type] = x.value; if (p.year && p.month && p.day) return `${p.year}-${p.month}-${p.day}`; }
  return new Date(ms - 8*3600000).toISOString().slice(0,10); };
// A real calendar date "YYYY-MM-DD" (rejects "12/31/2026", "2026-02-31", "tomorrow").
const isDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && (() => { const d = new Date(s + "T00:00:00Z"); return !isNaN(d) && d.toISOString().slice(0,10) === s; })();
// Optional text field from a client body -> string or null (never an object: D1 would 500 on it).
const str = (v, n = 200) => v == null || v === "" ? null : String(typeof v === "object" ? JSON.stringify(v) : v).slice(0, n);
const placeholders = n => Array(n).fill("?").join(",");
const chunk = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n)); return out; };
// Multi-row INSERT statements, each under D1's 100-bound-parameter cap.
function multiInsert(db, head, cols, rows, tail = "") {
  const per = Math.max(1, Math.floor(99 / cols));
  return chunk(rows, per).map(part => db.prepare(`${head} VALUES ${part.map(() => "(" + placeholders(cols) + ")").join(",")} ${tail}`).bind(...part.flat()));
}
// db.batch counts as ONE D1 query on the Free plan (50 per request); keep each batch modest.
async function runBatches(db, sts) { for (const part of chunk(sts, 100)) if (part.length) await db.batch(part); }
// SQLite's BINARY order for TEXT (UTF-8 bytes = code points), NULL first: JS sorts that match ORDER BY.
const binCmp = (a, b) => {
  if (a == null || b == null) return a == null ? (b == null ? 0 : -1) : 1;
  a = String(a); b = String(b); if (a === b) return 0;
  for (let i = 0, n = Math.min(a.length, b.length); i < n;) { const x = a.codePointAt(i), y = b.codePointAt(i); if (x !== y) return x < y ? -1 : 1; i += x > 0xffff ? 2 : 1; }
  return a.length < b.length ? -1 : 1;
};
// Names as people read them ("de la Cruz" among the Ds, "Student 2" before "Student 10"), with ONE collator made once:
// a class list of a thousand students sorts in about 2 ms (a collator built for each comparison took 30 ms and more).
let nameColl = null;
const nameCmp = (a, b) => (nameColl || (nameColl = new Intl.Collator("en", { numeric: true, sensitivity: "base" }))).compare(String(a || ""), String(b || ""));
// Rate-limit / account events: the only ones read by (event, ts). idx_events_event_ts is PARTIAL on exactly
// this list (migrate_029), so the high-volume lock/unlock/install/password events write one index row less.
// A query can use it only when it repeats this exact term: every (event, ts) query adds " AND " + RL_EV.
const RL_EV = "event IN ('login_fail','pay_code_new','pay_start','pay_stripe','pay_bank','signup','stripe_sess','code_sent','code_send_failed','reset_request','email_verified')";
// Helper heartbeat (28 Oct 2026, free-plan scale): the server tells each helper how often to ping (BEAT_S, default
// 600 s = one request + one row a student every 10 min of a quiz; was 300). The live monitor calls a lock "dark"
// after two missed pings + 1 min. Old helpers keep pinging every 300 s, well inside that window.
const beatSecs = env => Math.max(120, Math.min(900, Number(env.BEAT_S || 600) || 600));
const staleMsFor = env => (2 * beatSecs(env) + 60) * 1000;
const EVENT_DAYS = 120;    // retention: activity events are deleted after 120 days (privacy.html)
const rid = (n=6) => Array.from(crypto.getRandomValues(new Uint8Array(n))).map(b=>"ABCDEFGHJKMNPQRSTUVWXYZ23456789"[b%30]).join("");
const hex = a => Array.from(new Uint8Array(a)).map(b=>b.toString(16).padStart(2,"0")).join("");
const CORS = { "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"Content-Type, X-LOCKqz-Teacher, X-LOCKqz-Sync", "Access-Control-Allow-Methods":"GET, POST, OPTIONS", "Access-Control-Max-Age":"86400",
  "Strict-Transport-Security":"max-age=31536000", "X-Content-Type-Options":"nosniff" };   // https only; an answer is only ever what its type says
const json = (o, s=200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type":"application/json", ...CORS } });

// Build stamp: deploy.sh replaces the two placeholders in its staging copy (same build -> both hosts).
const BUILD_VERSION = "__LQZ_VERSION__", BUILD_ID = "__LQZ_BUILD__";
const buildInfo = () => ({ version: BUILD_VERSION.startsWith("__") ? "dev" : BUILD_VERSION, api: BUILD_ID.startsWith("__") ? "dev" : BUILD_ID });

// Password hashing: PBKDF2-SHA256 with a per-user salt.
// Workers Free allows ~10 ms CPU per request; 100k rounds cost ~23 ms (measured), so new hashes use
// 20k rounds (~5 ms) and, when the Pages secret PW_PEPPER is set, an HMAC pepper first (a stolen
// database alone is then useless for guessing). Stored as "p2$<rounds>$<peppered 0|1>$<hex>".
// Old hashes (bare hex = 100k rounds, no pepper) stay valid and are re-hashed at the next login.
const PW_ROUNDS = 20000;
async function pbkdf2(pw, salt, rounds) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  return hex(await crypto.subtle.deriveBits({ name:"PBKDF2", hash:"SHA-256", salt:new TextEncoder().encode(salt), iterations:rounds }, key, 256));
}
async function hashPw(pw, salt, pepper = "") {
  const pep = pepper ? 1 : 0;
  const input = pep ? await hmacHex(pepper, "lqz-pw:" + pw) : pw;
  return `p2$${PW_ROUNDS}$${pep}$` + await pbkdf2(input, salt, PW_ROUNDS);
}
// -> { ok, rehash }: rehash = the stored hash uses an older/costlier setting (re-hash it now).
async function checkPw(pw, salt, stored, pepper = "") {
  stored = String(stored || "");
  const m = stored.match(/^p2\$(\d+)\$([01])\$([0-9a-f]{64})$/);
  if (!m) { const ok = sameHex(await pbkdf2(pw, salt, 100000), stored); return { ok, rehash: ok }; }
  if (m[2] === "1" && !pepper) return { ok: false, rehash: false };   // pepper secret missing: never accept
  const input = m[2] === "1" ? await hmacHex(pepper, "lqz-pw:" + pw) : pw;
  const ok = sameHex(await pbkdf2(input, salt, Number(m[1])), m[3]);
  return { ok, rehash: ok && (Number(m[1]) !== PW_ROUNDS || (m[2] === "0" && !!pepper)) };
}

// /live is polled every ~10 s by the dashboard AND the Sync tab's gate loop. The answer is the same for
// every authorized caller, so it is computed at most once per LIVE_CACHE_MS (default 8 s) per quiz and
// shared: a per-isolate memory cache plus the colo's Cache API (no D1 reads). Student events do NOT clear
// it (a 100-student class locks/unlocks every few seconds, which would defeat the sharing): a lock or an
// unlock shows within 8 s -- the gate loop itself only runs every 10 s. Starting/stopping a gate and a
// Sync that changed quiz dates clear it.
const LIVE_MEM = new Map();
// /live paid check (D1 Free: 5M rows read/day): a "paid" answer is reused for PAID_TTL ms -- in this
// isolate, and in this data center's cache per quiz (one Sync tab = one data center). Unpaid emails are
// re-checked every round, so a new payment admits at once; a voided payment stops admitting within PAID_TTL.
const PAID_MEM = new Map(), PAID_TTL = 300000;
const SETTLE_MEM = new Map();   // payment code -> when Stripe was last asked about its checkout (stripeSettle)
const WRITE_CAP = e => /row write limit|exceeded D1.*writ/i.test(String(e));
const liveKey = (quiz, codes) => `${quiz}|${codes ? 1 : 0}`;
// Shared answers kept in the data center's cache sit under a path nobody can guess (a tag derived from the site's
// secret), so no address on the site can ever hand one out by its quiz number.
let CACHE_TAG = { s: null, t: "" };
const liveCacheReq = (origin, key) => new Request(`${origin}/__lqz_cache/live/${encodeURIComponent(key)}`);
async function liveBust(origin, quizId) {
  const ou = String(quizId || "").split("-")[0];
  const keys = [];
  for (const q of [quizId, ou]) for (const c of [0, 1]) keys.push(liveKey(q, c));
  keys.forEach(k => LIVE_MEM.delete(k));
  try { if (typeof caches !== "undefined" && caches.default) await Promise.all(keys.map(k => caches.default.delete(liveCacheReq(origin, k)))); } catch {}
}
// A quiz opened from Content/Lessons: /d2l/le/content/<ou>/fullscreen/<topic>/ViewLocation?...&location=<quiz URL>.
const innerUrl = u => { try { const x = new URL(String(u || "")); if (/^\/d2l\/le\/(content|lessons)\/\d+\//i.test(x.pathname)) { const loc = x.searchParams.get("location") || ""; if (loc.startsWith("/d2l/")) return x.origin + loc; } } catch {} return String(u || ""); };
const ids = u => (u = innerUrl(u), { qi: (u.match(/[?&]qi=(\d+)/) || u.match(/[?&]quizId=(\d+)/) || [])[1] || null,
                    ou: (u.match(/[?&]ou=(\d+)/) || u.match(/\/home\/(\d+)/) || [])[1] || null });
// The exam itself is on the screen: its attempt page, or a staff Preview (Brightspace opens a Preview for a teaching
// assistant or any other staff role without the exam's password, hidden exams too). Read from the URL's own path and
// query only, as the apps do.
const inExamUrl = u => { try { const x = new URL(innerUrl(u)); if (!/^\/d2l\/lms\/quizzing\//i.test(x.pathname)) return false;
  return /\/attempt\//i.test(x.pathname) || /^\/d2l\/lms\/quizzing\/.*preview/i.test(x.pathname) || /(^|&)isprv=1(&|$)/i.test(x.search.replace(/^\?/, "")); } catch { return false; } };

// ---- Device authentication (23 Oct 2026) ----
// Each install has a random 256-bit key in a file only the root/SYSTEM helper can read. The helper
// registers it once (/register) and signs every device report and every password request:
//   X-LOCKqz-Device: <device_id>   X-LOCKqz-Time: <unix seconds>
//   X-LOCKqz-Sig: hex(HMAC-SHA256(key, "POST\n" + path + "\n" + time + "\n" + sha256hex(body)))
// With the Pages variable REQUIRE_SIGNED=1, unsigned device writes and password requests are refused,
// so a script that never installed LOCKqz can no longer fake a lock and read the quiz password.
// Without it (rollout), old unsigned installs keep working, but a registered device can never be
// impersonated and unsigned heartbeats can never keep a lock alive.
const SIG_WINDOW_S = 300;
// Per-minute code for a quiz: stable seed + HMAC(minute). Released to the locked app only; the app
// types it and never shows it, so a code a student exfiltrates stops working within ~60 seconds.
// Rotation period for the gated quiz password: 5 minutes (the hide-gate already keeps unlocked
// students out; a longer period means a student who pastes a little late is not rejected).
const ROT_MS = 300000;
// OSAS / Brightspace accommodations (26 Oct 2026). Brightspace lets an attempt that STARTED before the
// quiz's end date keep running past it (time limit x a student's Classlist time multiplier / extra
// time, plus the late limit and grace period). The latest moment anyone may still be inside a gated
// quiz = end + over_min (computed at Sync from the quiz's own timing settings, worst-case multiplier
// ACCOM_MULT, default 3x); unknown or unbounded timing (untimed, "allow normal submission" after the
// limit, an old row) = end + UNTIMED_OVER_MIN (the helper's own unknown-end cap, 6 h). The helper's
// failsafe cap and the server's quiz_ended release both use this, never the bare end date.
const UNTIMED_OVER_MIN = 360;
const overMinOf = (q, mult) => {
  const tl = Number(q && q.tl), late = q && q.late != null && q.late !== "" ? Number(q.late) : NaN;
  if (!(tl > 0) || !Number.isFinite(tl) || ![1, 2].includes(late)) return null;   // untimed / unbounded / unknown
  const lateMin = late === 1 ? Math.max(0, Number(q.late_min) || 0) : 0, grace = Math.max(0, Number(q.grace) || 0);
  return Math.min(7 * 1440, Math.ceil(tl * mult + lateMin + grace));
};
const latestEndMs = (end, over) => { const e = end ? Date.parse(end) : NaN; if (isNaN(e)) return NaN;
  const o = over == null || over === "" || isNaN(Number(over)) ? UNTIMED_OVER_MIN : Math.max(0, Number(over)); return e + o * 60000; };
// REQUIRE_GATE: the Sync tab gates a protected quiz from this long before its start (sync.js AG_MS).
// Earlier than that no gate CAN be running, and Brightspace itself keeps everyone without special access
// (an OSAS early sitting / makeup) out before the start, so the password is not held then.
const GATE_LEAD_MS = 60 * 60000;
// Assistive tools a professor (or OSAS through the professor) may allow ONE student during a locked
// quiz. Browser extensions are otherwise all off while locked; desktop screen readers, dictation, zoom
// and text-to-speech are never touched. Keys only: each helper maps a key to fixed extension ids in
// its own code (never ids from the network). Keep in sync with mac/browser-policy.py + windows/browser-policy.ps1.
const ASSIST_TOOLS = { readwrite: "Read&Write", equatio: "Equatio", cowriter: "Co:Writer", snapread: "Snap&Read", readaloud: "Read Aloud" };
const assistList = v => { let a = []; try { a = Array.isArray(v) ? v : JSON.parse(v || "[]"); } catch {} return [...new Set((Array.isArray(a) ? a : []).map(String).filter(k => Object.prototype.hasOwnProperty.call(ASSIST_TOOLS, k)))]; };
// Exams another exam tool runs (sweep 42): Respondus LockDown Browser and Monitor, Proctorio, Honorlock, ProctorU and the
// like bring their own browser, extension or exam password (often one the tool put on the exam itself), and LOCKqz's
// password or its lock (extensions off, browsers it cannot police closed) would stop that exam. Known by what those tools
// write into the exam's name in Brightspace (Respondus: "- Requires Respondus LockDown Browser"; Proctorio: "(Remotely
// Proctored)" / "(Secure Browser)"), or by the Sync (sync.js reads the exam's own description: tool). LOCKqz never takes
// such an exam: auto-protect skips it, an exam it held is let go at the next Sync, and it cannot be switched on.
const EXAM_TOOLS = [[/lock\s*down\s*browser|respondus/i, "Respondus LockDown Browser"], [/proctorio|\(remotely proctored\)|\(secure browser\)/i, "Proctorio"],
  [/honorlock/i, "Honorlock"], [/\bproctor\s?u\b/i, "ProctorU"], [/examity/i, "Examity"], [/proctortrack/i, "Proctortrack"], [/meazure/i, "Meazure Learning"],
  [/proctor\s?360/i, "Proctor360"], [/safe exam browser/i, "Safe Exam Browser"], [/examplify|examsoft/i, "ExamSoft"]];
const EXAM_TOOL_NAMES = new Set(EXAM_TOOLS.map(t => t[1]));
const examTool = (name, said) => { const n = String(name || ""); for (const [re, t] of EXAM_TOOLS) if (re.test(n)) return t; return typeof said === "string" && EXAM_TOOL_NAMES.has(said) ? said : null; };
// Exam rules (owner, 27 Nov 2026): what students may use in an exam beside Brightspace, set by the professor row by
// row. Each row's programs and addresses are LOCKqz's own (mac/rules-catalog.json, shipped in every app); the server
// keeps only the keys and sends the blocked ones. AI has no row: it is always blocked. Messaging and the rows with AI
// inside start blocked: a row whose AI LOCKqz cannot turn off on its own (Dropbox, Box, e-textbooks, MATLAB) is a row with AI
// inside. RULE_KEYS / RULE_BLOCKED / RULE_NEVER_CLOSE / RULE_BASE follow the catalog (test_rules.mjs).
const RULE_KEYS = ["word", "excel", "powerpoint", "gdocs", "gsheets", "gslides", "iwork", "gdrive", "onedrive", "icloud", "dropbox", "box", "applenotes", "onenote", "obsidian", "plainnotes", "sticky", "pdf", "ebooks", "calc", "desmos", "geogebra", "solvers", "python", "rstudio", "matlab", "stats", "vscode", "search", "wiki", "web", "text", "chat", "email", "calls", "youtube", "social", "homework", "writing", "translate"];
const RULE_BLOCKED = ["dropbox", "box", "ebooks", "solvers", "matlab", "text", "chat", "email", "calls", "youtube", "social", "homework", "writing", "translate"];
const RULE_PRESET = { open: RULE_BLOCKED, notes: [...RULE_BLOCKED, "search", "wiki", "web"] };
const RULE_LABEL = { open: "Notes + internet", notes: "Notes only", custom: "Custom" };
// Program names a professor's "Also block" never closes (the system, browsers, LOCKqz); the apps check again.
const RULE_NEVER_CLOSE = new Set(["finder", "dock", "loginwindow", "windowserver", "systemuiserver", "controlcenter", "notificationcenter", "launchd", "kernel_task", "cfprefsd", "coreaudiod", "spotlight", "system settings", "system preferences", "voiceover", "screen time", "explorer", "svchost", "csrss", "winlogon", "lsass", "services", "smss", "wininit", "dwm", "system", "idle", "registry", "fontdrvhost", "sihost", "ctfmon", "conhost", "runtimebroker", "taskhostw", "searchhost", "startmenuexperiencehost", "shellexperiencehost", "textinputhost", "audiodg", "spoolsv", "msmpeng", "securityhealthservice", "lockapp", "logonui", "userinit", "narrator", "magnify", "osk", "nvda", "jfw", "zoomtext", "init", "systemd", "xorg", "xwayland", "gnome-shell", "plasmashell", "kwin_x11", "kwin_wayland", "mutter", "gdm", "sddm", "lightdm", "dbus-daemon", "pulseaudio", "pipewire", "wireplumber", "networkmanager", "xfwm4", "xfce4-session", "cinnamon", "orca", "python", "python3", "pythonw", "powershell", "pwsh", "bash", "sh", "zsh", "cmd", "osascript", "wscript", "cscript", "lockqz", "lockqzd", "lockqz-agent", "chrome", "google chrome", "chromium", "msedge", "microsoft edge", "edge", "firefox", "safari", "brave", "brave browser", "arc", "opera", "vivaldi", "librewolf", "waterfox", "floorp", "zen", "brightspace", "pulse"]);
// Always open in an exam (Brightspace, sign-in, LOCKqz): a professor's "Also block" never takes them away.
const RULE_BASE = ["brightspace.com", "d2l.com", "lms.usc.edu", "login.usc.edu", "shibboleth.usc.edu", "my.usc.edu", "lockqz.com", "lockqz.pages.dev", "accounts.google.com", "login.microsoftonline.com", "login.live.com", "duosecurity.com", "okta.com", "challenges.cloudflare.com", "youtube.com/embed", "youtube-nocookie.com", "kaltura.com", "panopto.com", "player.vimeo.com"];
const rulesOn = env => String(env.RULES_ON || "") === "1";
const underHost = (h, d) => h === d || h.endsWith("." + d);
// A site the professor typed -> its host ("https://www.investopedia.com/x" -> "investopedia.com"), "" if not a site.
const ruleHost = v => { let s = String(v || "").trim().toLowerCase().replace(/^[a-z][a-z0-9+.-]*:\/\//, "").replace(/[/?#].*$/, "").replace(/:\d+$/, "").replace(/\.$/, "");
  if (s.startsWith("www.")) s = s.slice(4);
  return s.length <= 100 && /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z][a-z0-9-]+$/.test(s) ? s : ""; };
// An AI site (on the AI list, or a part of one): never opened by a professor's "Also allow".
const aiSite = h => AI_DOMAINS.some(e => !e.includes("/") && underHost(h, e));
// A stored or posted rule -> { p, b, allow, block } (only known keys and well-formed entries), null if none.
function ruleOf(v) {
  let r = v; if (typeof r === "string") { try { r = JSON.parse(r); } catch { return null; } }
  if (!r || typeof r !== "object") return null;
  const p = Object.prototype.hasOwnProperty.call(RULE_LABEL, r.p) ? r.p : "custom";
  if (p !== "custom") return { p, b: [...RULE_PRESET[p]], allow: [], block: [] };
  const b = RULE_KEYS.filter(k => Array.isArray(r.b) && r.b.includes(k));
  const allow = [...new Set((Array.isArray(r.allow) ? r.allow : []).map(ruleHost).filter(Boolean))].slice(0, 20);
  // "Spotify" / "Spotify.app" / "spotify.exe" = a program (kept as typed); anything else that is a site = its host.
  const block = [...new Set((Array.isArray(r.block) ? r.block : []).map(x => String(x || "").trim()).filter(Boolean)
    .map(x => !/\.(app|exe)$/i.test(x) && ruleHost(x) || (/^[A-Za-z0-9][A-Za-z0-9 ._&+()'-]{0,59}$/.test(x) ? x : "")).filter(Boolean))].slice(0, 20);
  // The same switches as a preset, with nothing typed: that preset (its name on the exam's pill).
  const same = Object.keys(RULE_PRESET).find(k => RULE_PRESET[k].length === b.length && RULE_PRESET[k].every(x => b.includes(x)));
  if (same && !allow.length && !block.length) return { p: same, b: [...RULE_PRESET[same]], allow, block };
  return { p, b, allow, block };
}
// The professor's typed sites and programs that cannot be used -> what to tell them ("" when all are fine).
function ruleProblem(r, keep = []) {
  for (const h of r.allow) if (aiSite(h)) return `${h} is AI. LOCKqz always blocks it.`;
  for (const x of r.block) {
    const prog = /\.(app|exe)$/i.test(x) || !ruleHost(x), h = /\.exe$/i.test(x) ? "" : ruleHost(x);
    // keep: the school's own Brightspace sites (BS_HOSTS), as needed as the ones every school has.
    if (h && [...RULE_BASE, ...keep].some(e => { const eh = e.split("/")[0]; return underHost(eh, h) || underHost(h, eh); })) return `${x} is needed for the exam or sign-in.`;
    if (prog && RULE_NEVER_CLOSE.has(x.toLowerCase().replace(/\.(app|exe)$/, ""))) return `${x} cannot be closed.`;
  }
  return "";
}
const ruleSent = r => ({ v: 1, label: RULE_LABEL[r.p], b: r.b, allow: r.allow, block: r.block });
const minuteBucket = () => Math.floor(Date.now() / ROT_MS);
async function rotatingPw(secret, ou, qi, bucket) {
  const h = await hmacHex(String(secret||"lqz-fallback"), `lqz-rot:${ou}:${qi}:${bucket}`);
  return "LQ-" + h.slice(0, 10).toUpperCase();
}
const enc = new TextEncoder();
const unixNow = () => Math.floor(Date.now() / 1000);
const inviteCutoff = env => { const d = Number(env?.INVITE_TTL_DAYS ?? 30); return d > 0 ? new Date(Date.now() - d * 86400000).toISOString() : ""; };   // unused invite codes expire after INVITE_TTL_DAYS (default 30; 0 = off)
async function sha256hex(bytes) { return hex(await crypto.subtle.digest("SHA-256", bytes)); }
async function hmacHex(keyText, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(keyText), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}
function sameHex(a, b) {   // constant-time compare
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
// Returns the device row too (dev), so callers need no second read of devices.
// ---- Google sign-in: an ID token from Google Identity Services, checked here against Google's public
// keys (no client secret anywhere). GOOGLE_CLIENT_ID empty = Google sign-in off (email codes only). ----
const G_ISS = new Set(["accounts.google.com", "https://accounts.google.com"]);
let G_KEYS = null, G_KEYS_AT = 0;
async function googleKeys(env, fresh) {
  if (env.GOOGLE_JWKS_TEST) return JSON.parse(env.GOOGLE_JWKS_TEST).keys || [];   // tests only
  if (!fresh && G_KEYS && Date.now() - G_KEYS_AT < 3600000) return G_KEYS;
  const r = await fetch("https://www.googleapis.com/oauth2/v3/certs");
  if (!r.ok) throw new Error("google keys " + r.status);
  G_KEYS = (await r.json()).keys || []; G_KEYS_AT = Date.now(); return G_KEYS;
}
const b64uBytes = s => { s = String(s).replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "="; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
async function verifyGoogleIdToken(env, jwt, nonce) {
  const cid = String(env.GOOGLE_CLIENT_ID || ""); if (!cid) return { ok: false, why: "off" };
  const parts = String(jwt || "").split("."); if (parts.length !== 3 || jwt.length > 8000) return { ok: false, why: "format" };
  let h, pl; try { h = JSON.parse(new TextDecoder().decode(b64uBytes(parts[0]))); pl = JSON.parse(new TextDecoder().decode(b64uBytes(parts[1]))); } catch { return { ok: false, why: "format" }; }
  if (!h || h.alg !== "RS256" || !h.kid || !pl || typeof pl !== "object") return { ok: false, why: "alg" };
  let jwk = null;
  try { jwk = (await googleKeys(env)).find(k => k.kid === h.kid) || null;
        if (!jwk && !env.GOOGLE_JWKS_TEST) jwk = (await googleKeys(env, true)).find(k => k.kid === h.kid) || null; }   // Google rotated its keys
  catch { return { ok: false, why: "keys" }; }
  if (!jwk) return { ok: false, why: "kid" };
  let good = false;
  try {
    const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    good = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64uBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
  } catch { good = false; }
  if (!good) return { ok: false, why: "signature" };
  const nowS = Date.now() / 1000;
  if (!G_ISS.has(pl.iss)) return { ok: false, why: "iss" };
  if (pl.aud !== cid) return { ok: false, why: "aud" };
  if (!(Number(pl.exp) > nowS - 60) || (pl.iat && Number(pl.iat) > nowS + 300)) return { ok: false, why: "expired" };
  if (nonce != null && pl.nonce !== nonce) return { ok: false, why: "nonce" };
  if (!(pl.email_verified === true || pl.email_verified === "true") || typeof pl.email !== "string" || !pl.email.includes("@")) return { ok: false, why: "email" };
  return { ok: true, email: pl.email.trim().toLowerCase(), hd: typeof pl.hd === "string" ? pl.hd.toLowerCase() : null, name: typeof pl.name === "string" ? pl.name.trim().slice(0, 100) || null : null };
}

async function verifyDevice(request, raw, db) {
  const id = (request.headers.get("X-LOCKqz-Device") || "").trim();
  const ts = (request.headers.get("X-LOCKqz-Time") || "").trim();
  const sig = (request.headers.get("X-LOCKqz-Sig") || "").trim().toLowerCase();
  if (!id || !ts || !sig) return { ok: false, why: "unsigned" };
  const t = Number(ts);
  if (!Number.isFinite(t) || Math.abs(unixNow() - t) > SIG_WINDOW_S) return { ok: false, why: "clock", id };
  const d = await db.prepare("SELECT device_key, revoked, student, student_verified, version, platform, last_seen FROM devices WHERE device_id=?").bind(id).first();
  if (!d || !d.device_key) return { ok: false, why: "unregistered", id };
  if (d.revoked) return { ok: false, why: "revoked", id };
  const msg = `POST\n${new URL(request.url).pathname}\n${ts}\n${await sha256hex(raw)}`;
  return request.method === "POST" && sameHex(await hmacHex(d.device_key, msg), sig) ? { ok: true, id, dev: d } : { ok: false, why: "bad signature", id };
}
// C10 (USC first): the one Brightspace this server serves. Env BS_HOSTS = comma-separated hosts.
const bsHosts = env => String(env.BS_HOSTS || "brightspace.usc.edu,usc.brightspace.com").toLowerCase().split(",").map(s => s.trim()).filter(Boolean);
const hostOf = u => { try { return new URL(String(u)).host.toLowerCase(); } catch { return ""; } };
// Mask a roster name for the pre-verification "Is this you?" prompt: "Jane Q Smith" -> "J*** Q*** S***".
const maskName = n => n ? String(n).trim().split(/\s+/).map(w => w.slice(0, 1).toUpperCase() + "***").join(" ") : null;
const isRegistered = async (db, id) => !!(id && await db.prepare("SELECT 1 AS r FROM devices WHERE device_id=? AND device_key IS NOT NULL").bind(String(id)).first());

// ---- Student email verification (25 Oct 2026) ----
// A device's student email counts (quiz gate, professor's "Ready" list) only after the student
// types the 6-digit code LOCKqz emailed to it. Codes: 15 minutes, 5 tries, only a hash is stored.
// Mail goes out through Amazon SES when it is configured (sesOn below); otherwise, and as SES's fallback, through
// Gmail SMTP (free, 500/day) using Pages secrets MAIL_USER + MAIL_APP_PASSWORD.
// Without those secrets codes are off and an email is accepted after the roster check (old behaviour).
const CODE_MS = 15 * 60000, CODE_TRIES = 5;
// A slip in ".edu" at the end of an email (".sdu", ".esdu", ".eud": one letter wrong, extra or swapped; none is a real
// ending) is read as ".edu", so an address a browser saved with the slip still signs in and still gets its reset code.
// Also taken out: spaces inside the address, a dot or comma left at its end, a comma typed for a dot after the @; ".ed"
// and ".du" (a letter short) are read as ".edu" too.
const eduFix = raw => { let email = String(raw || "").replace(/\s+/g, "").replace(/[.,;]+$/, "");
  const at = email.lastIndexOf("@"); if (at > 0) email = email.slice(0, at) + email.slice(at).replace(/,/g, ".");
  const m = /^(.+\.)([a-z]{2,4})$/.exec(email); if (!m || m[2] === "edu") return email;
  const l = m[2], near = l.length === 2 ? (l === "ed" || l === "du") : l.length === 3 ? ([0, 1, 2].filter(i => l[i] !== "edu"[i]).length === 1 || [...l].sort().join("") === "deu")
    : [0, 1, 2, 3].some(i => l.slice(0, i) + l.slice(i + 1) === "edu");
  return near ? m[1] + "edu" : email; };
const NO_ACCOUNT = "No LOCKqz account uses that email. Check the spelling.";
const TOO_MANY_CODES = "We already emailed you several codes. Use the newest one (check Spam or Junk). You can ask for another in an hour.";
const EMAIL_OK = e => /^[a-z0-9._%+'-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(e);   // ' is a real email character (o'brien@...)
// Trial testers (FEE_EXEMPT in wrangler.toml, comma-separated): never pay (student fee or professor fee)
// and get the test-run welcome. Everyone else pays.
// Free forever (FREE_FOREVER, same form; owner, 19 Nov 2026): never pay either, with no trial and no end date.
// It is a list of its own so that ending the trial (emptying FEE_EXEMPT) changes nothing for them.
const listSet = v => String(v || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
const exemptSet = env => new Set([...listSet(env.FEE_EXEMPT), ...listSet(env.FREE_FOREVER)]);
const isExempt = (env, e) => !!e && exemptSet(env).has(String(e).trim().toLowerCase());
// Professor fee off (PROF_FEE_OFF = "1"; owner, 21 Dec 2026): no professor is asked to pay. A signed-up professor
// counts as paid for as long as it is set (nothing is written, so taking it back restores what each had paid).
const profFree = env => String(env.PROF_FEE_OFF || "") === "1";
const isForever = (env, e) => !!e && listSet(env.FREE_FOREVER).includes(String(e).trim().toLowerCase());
const WELCOME_FOREVER = "Welcome to LOCKqz! LOCKqz is free for you, forever.\n\nThank you for joining me on the USC students\u2019 edification journey.\n\nLocks keep honest people honest.";
const WELCOME = "Welcome to the LOCKqz test run! You are exempt from paying during this trial period. Have fun testing!\n\nThank you for joining me on the USC students\u2019 edification journey.\n\nLocks keep honest people honest.";
const b64 = s => btoa(String.fromCharCode(...enc.encode(s)));
// Minimal SMTP client over a TLS socket. `open` returns { readable, writable } (cloudflare:sockets).
// to: one address or a list (each recipient gets its own copy; the others' addresses are never shown).
// html: optional HTML part (multipart/alternative). replyTo: optional Reply-To (e.g. the professor).
// fromAddr: the address shown in From (a Gmail "Send mail as" alias such as support@lockqz.com); default the login.
async function smtpSend(open, { user, pass, to, subject, text, html = null, fromName = "LOCKqz", replyTo = null, fromAddr = null }) {
  const rcpts = (Array.isArray(to) ? to : [to]).map(x => String(x || "").trim()).filter(x => x && /^[^@\s<>]+@[^@\s<>]+$/.test(x));
  if (!rcpts.length) throw new Error("smtp no recipient");
  const sock = await open();
  const w = sock.writable.getWriter(), r = sock.readable.getReader(), dec = new TextDecoder();
  let buf = "";
  const reply = async () => {             // one full (possibly multi-line) reply -> code
    for (;;) {
      const lines = buf.split("\r\n");
      for (let i = 0; i < lines.length - 1; i++)
        if (/^\d{3} /.test(lines[i])) { buf = lines.slice(i + 1).join("\r\n"); return Number(lines[i].slice(0, 3)); }
      const { value, done } = await r.read();
      if (done) throw new Error("smtp closed");
      buf += dec.decode(value, { stream: true });
    }
  };
  const say = async (line, want) => {
    if (line !== null) await w.write(enc.encode(line + "\r\n"));
    const c = await reply();
    if (!want.includes(c)) throw new Error(`smtp ${c} after ${String(line || "greeting").split(" ")[0]}`);
  };
  try {
    await say(null, [220]);
    await say("EHLO lockqz.com", [250]);
    await say("AUTH PLAIN " + b64("\0" + user + "\0" + pass), [235]);
    await say(`MAIL FROM:<${user}>`, [250]);
    for (const r of rcpts) await say(`RCPT TO:<${r}>`, [250, 251]);
    await say("DATA", [354]);
    const dot = t => String(t == null ? "" : t).split("\n").map(l => (l.startsWith(".") ? "." + l : l)).join("\r\n");
    const subj = /^[\x20-\x7e]*$/.test(subject) ? subject : "=?utf-8?B?" + b64(subject) + "?=";   // RFC 2047 for non-ASCII
    const head = [`From: ${fromName} <${fromAddr || user}>`, rcpts.length === 1 ? `To: <${rcpts[0]}>` : `To: ${fromName} <${fromAddr || user}>`,
      ...(replyTo ? [`Reply-To: <${replyTo}>`] : []), `Subject: ${subj}`,
      `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
      `Message-ID: <${crypto.randomUUID()}@lockqz.com>`, "MIME-Version: 1.0"];
    let msg;
    if (html) {
      const b = "lqz" + crypto.randomUUID().replace(/-/g, "");
      msg = [...head, `Content-Type: multipart/alternative; boundary="${b}"`, "", `--${b}`,
        "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: 8bit", "", dot(text), "", `--${b}`,
        "Content-Type: text/html; charset=utf-8", "Content-Transfer-Encoding: 8bit", "", dot(html), "", `--${b}--`].join("\r\n");
    } else msg = [...head, "Content-Type: text/plain; charset=utf-8", "Content-Transfer-Encoding: 8bit", "", dot(text)].join("\r\n");
    await say(msg + "\r\n.", [250]);
    try { await w.write(enc.encode("QUIT\r\n")); } catch {}
  } finally { try { await sock.close?.(); } catch {} }
  return true;
}
// The code email's text. web: false = the LOCKqz app on a computer, true = the download-page sign-in,
// "prof" = professor sign-up on professor.lockqz.com.
function codeText(env, to, code, web) {
  if (web === "reset") return `Your LOCKqz password reset code is ${code}\n\nType it on professor.lockqz.com with your new password. It expires in 15 minutes.\n\nIf you did not ask for this, ignore this email: your password stays the same.`;
  if (web === "prof") return `Your LOCKqz sign-up code is ${code}\n\nType it on professor.lockqz.com to create your professor account. It expires in 15 minutes.\n\nIf you did not ask for this, ignore this email.`;
  return web ? `Your LOCKqz sign-in code is ${code}\n\nType it on lockqz.com to open your account. It expires in 15 minutes.\n\nIf you did not ask for this, ignore this email.`
    : (isForever(env, to) ? WELCOME_FOREVER + "\n\n" : isExempt(env, to) ? WELCOME + "\n\n" : "") + `Your LOCKqz code is ${code}\n\nType it into the LOCKqz window on your computer. It expires in 15 minutes.\n\nIf you did not ask for this, ignore this email.`;
}
function codeMail(env, to, code, web = false) {
  const subject = `Your LOCKqz code: ${code}`;
  const text = codeText(env, to, code, web);
  return { subject, text, html: autoHtml(text) };
}
async function sendCode(env, to, code, web = false) {
  const subject = `Your LOCKqz code: ${code}`;
  const text = codeText(env, to, code, web);
  const html = mailLinks(env, autoHtml(text));
  if (typeof env.MAIL_SINK === "function") return env.MAIL_SINK({ to, subject, text, html, code });   // tests
  const open = typeof env.MAIL_OPEN === "function" ? env.MAIL_OPEN   // tests: fake SMTP server
    : async () => (await import("cloudflare:sockets")).connect({ hostname: env.MAIL_HOST || "smtp.gmail.com", port: Number(env.MAIL_PORT || 465) },
                                { secureTransport: "on", allowHalfOpen: false });
  return smtpSend(open, { user: env.MAIL_USER, pass: String(env.MAIL_APP_PASSWORD).replace(/\s+/g, ""), to, subject, text, html,
    replyTo: env.MAIL_REPLY_TO || null, fromAddr: env.MAIL_FROM_ADDR || null });
}

// opts: { html, replyTo }. `to` may be a list (one SMTP session, one copy per recipient).
async function sendMail(env, to, subject, text, opts = {}) {
  if (typeof env.MAIL_SINK === "function") return env.MAIL_SINK({ to, subject, text, html: opts.html || null, replyTo: opts.replyTo || null });   // tests
  const open = typeof env.MAIL_OPEN === "function" ? env.MAIL_OPEN
    : async () => (await import("cloudflare:sockets")).connect({ hostname: env.MAIL_HOST || "smtp.gmail.com", port: Number(env.MAIL_PORT || 465) },
                                { secureTransport: "on", allowHalfOpen: false });
  return smtpSend(open, { user: env.MAIL_USER, pass: String(env.MAIL_APP_PASSWORD).replace(/\s+/g, ""), to, subject, text, html: opts.html || null,
    replyTo: opts.replyTo || env.MAIL_REPLY_TO || null, fromAddr: env.MAIL_FROM_ADDR || null });
}
// ---- Amazon SES (28 Oct 2026): the high-volume sender. On only when SES_ACCESS_KEY_ID + SES_SECRET_ACCESS_KEY
// (Pages secrets) and MAIL_FROM (an address on a domain verified in SES) exist; then every LOCKqz email goes
// through SES ($0.10 per 1,000) and the Gmail account above is only the fallback if SES refuses a send.
const sesOn = env => !!(env.SES_ACCESS_KEY_ID && env.SES_SECRET_ACCESS_KEY && env.MAIL_FROM);
const sesMax = env => Math.max(1, Number(env.SES_DAILY_MAX || 50000));   // your SES account's 24 h sending quota
const SES_BCC = 50;                                                      // SES: at most 50 recipients per message
const hexOf = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
async function hmacRaw(key, data) {
  const k = await crypto.subtle.importKey("raw", typeof key === "string" ? new TextEncoder().encode(key) : key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, new TextEncoder().encode(data));
}
// AWS Signature Version 4 (header form). headers: the extra headers to sign (host + x-amz-date are added).
async function sigv4({ method, host, path, query = "", headers = {}, body = "", region, service, key, secret, amzDate }) {
  const day = amzDate.slice(0, 8), h = { host, "x-amz-date": amzDate };
  for (const [n, v] of Object.entries(headers)) h[n.toLowerCase()] = v;
  const names = Object.keys(h).sort();
  const canon = [method, path, query, names.map(n => n + ":" + String(h[n]).trim().replace(/\s+/g, " ") + "\n").join(""), names.join(";"),
    hexOf(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body)))].join("\n");
  const scope = `${day}/${region}/${service}/aws4_request`;
  const sts = ["AWS4-HMAC-SHA256", amzDate, scope, hexOf(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(canon)))].join("\n");
  let k = await hmacRaw("AWS4" + secret, day);
  for (const part of [region, service, "aws4_request"]) k = await hmacRaw(k, part);
  return { authorization: `AWS4-HMAC-SHA256 Credential=${key}/${scope}, SignedHeaders=${names.join(";")}, Signature=${hexOf(await hmacRaw(k, sts))}`, signed: names };
}
// One SES API v2 SendEmail call per <= 50 recipients (a list goes as Bcc, so no student sees another's address).
async function sesSend(env, to, subject, text, opts = {}) {
  const region = String(env.SES_REGION || "us-east-1"), host = `email.${region}.amazonaws.com`, path = "/v2/email/outbound-emails";
  const from = String(env.MAIL_FROM), list = Array.isArray(to) ? to : [to];
  const go = typeof env.SES_FETCH === "function" ? env.SES_FETCH : fetch;   // tests: fake SES
  for (let i = 0; i < list.length; i += SES_BCC) {
    const part = list.slice(i, i + SES_BCC);
    const msg = { FromEmailAddress: `${env.MAIL_FROM_NAME || "LOCKqz"} <${from}>`,
      Destination: Array.isArray(to) ? { ToAddresses: [from], BccAddresses: part } : { ToAddresses: part },
      Content: { Simple: { Subject: { Data: subject, Charset: "UTF-8" },
        Body: { Text: { Data: String(text || ""), Charset: "UTF-8" }, ...(opts.html ? { Html: { Data: opts.html, Charset: "UTF-8" } } : {}) } } },
      ...(opts.replyTo ? { ReplyToAddresses: [opts.replyTo] } : {}),
      ...(env.SES_CONFIG_SET ? { ConfigurationSetName: String(env.SES_CONFIG_SET) } : {}) };
    const body = JSON.stringify(msg), amzDate = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const { authorization } = await sigv4({ method: "POST", host, path, headers: { "content-type": "application/json" }, body, region, service: "ses",
      key: String(env.SES_ACCESS_KEY_ID), secret: String(env.SES_SECRET_ACCESS_KEY), amzDate });
    const r = await go(`https://${host}${path}`, { method: "POST", headers: { "Content-Type": "application/json", "X-Amz-Date": amzDate, Authorization: authorization }, body });
    if (!r.ok) { let t = ""; try { t = (await r.text()).slice(0, 200); } catch {} const e = new Error(`ses ${r.status} ${t}`); e.ses = r.status; throw e; }
  }
  return true;
}
// ---- Resend (14 Nov 2026): sends LOCKqz's email From an address on lockqz.com, signed by lockqz.com itself
// (DKIM record resend._domainkey), so the From address and the signature are the same domain. On when
// RESEND_API_KEY (Pages secret) and RESEND_FROM (wrangler.toml) exist. Free plan: 100 emails a day (RESEND_DAILY_MAX).
//   RESEND_TEST_TO = "a@x,b@y"  only email to these addresses goes through Resend (first inbox checks); empty = all.
//   RESEND_CODES = "1"          sign-in codes go through Resend too.
//   GMAIL_BACKUP = "0"          email Resend cannot take is not sent from the Gmail address: it answers
//                               mail_busy / waits for a later tick instead.
const resendOn = env => !!(env.RESEND_API_KEY && env.RESEND_FROM);
const resendMax = env => Math.max(1, Number(env.RESEND_DAILY_MAX || 100));
const resendTo = (env, to) => { const t = String(env.RESEND_TEST_TO || "").toLowerCase().split(",").map(x => x.trim()).filter(Boolean);
  return !t.length || (!Array.isArray(to) && t.includes(String(to || "").trim().toLowerCase())); };
const resendCodes = env => (resendOn(env) || !!(env.SMTP2GO_API_KEY && env.RESEND_FROM) || !!(env.MAILJET_API_KEY && env.MAILJET_SECRET_KEY && env.RESEND_FROM)) && String(env.RESEND_CODES || "") === "1";
// Fewer emails (18 Nov 2026): WELCOME_MAIL = "0" sends no welcome email at sign-up (the dashboard shows the same steps);
// EXAM_REMIND_3H = "0" sends one install reminder per exam (2 days before, or at once for an exam made later) instead of two.
const welcomeMail = env => String(env.WELCOME_MAIL || "") !== "0";
const remind3h = env => String(env.EXAM_REMIND_3H || "") !== "0";
const gmailBackup = env => String(env.GMAIL_BACKUP || "") !== "0";
const RESEND_BCC = 49;                                                   // Resend: at most 50 recipients per message (To + Bcc)
const resendCost = to => Array.isArray(to) ? to.length + Math.ceil(to.length / RESEND_BCC) : 1;   // every recipient counts, the To copy too
// One Resend API call per <= 49 recipients (a list goes as Bcc, so no student sees another's address).
async function resendSend(env, to, subject, text, opts = {}) {
  const from = String(env.RESEND_FROM), list = Array.isArray(to) ? to : [to];
  const go = typeof env.RESEND_FETCH === "function" ? env.RESEND_FETCH : fetch;   // tests: fake Resend
  const pause = typeof env.RESEND_PAUSE === "function" ? env.RESEND_PAUSE : ms => new Promise(f => setTimeout(f, ms));
  for (let i = 0; i < list.length; i += RESEND_BCC) {
    const part = list.slice(i, i + RESEND_BCC);
    const body = JSON.stringify({ from: `${env.MAIL_FROM_NAME || "LOCKqz"} <${from}>`, ...(Array.isArray(to) ? { to: [from], bcc: part } : { to: part }),
      subject, text: String(text || ""), ...(opts.html ? { html: opts.html } : {}), ...(opts.replyTo ? { reply_to: [opts.replyTo] } : {}) });
    const send = () => go("https://api.resend.com/emails", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + String(env.RESEND_API_KEY).trim() }, body });
    let r = await send();
    if (r.status === 429) { await pause(1100); r = await send(); }   // Resend's per-second limit: one retry
    if (!r.ok) { let t = ""; try { t = (await r.text()).slice(0, 200); } catch {} const e = new Error(`resend ${r.status} ${t}`); e.resend = r.status; throw e; }
  }
  return true;
}
// ---- SMTP2GO (15 Nov 2026): the second sender From lockqz.com (DKIM s1220308._domainkey, return path em1220308).
// Same From (RESEND_FROM) and the same switches as Resend (RESEND_TEST_TO, RESEND_CODES, GMAIL_BACKUP); used when
// Resend's day is full or Resend refuses. On when SMTP2GO_API_KEY (Pages secret) and RESEND_FROM exist.
// Free plan: 200 a day (SMTP2GO_DAILY_MAX) and 1,000 a month (SMTP2GO_MONTHLY_MAX), the month starting on
// SMTP2GO_CYCLE_DAY (the account's billing day).
const smtp2goOn = env => !!(env.SMTP2GO_API_KEY && env.RESEND_FROM);
const s2gDayMax = env => Math.max(1, Number(env.SMTP2GO_DAILY_MAX || 200));
const s2gMonthMax = env => Math.max(1, Number(env.SMTP2GO_MONTHLY_MAX || 1000));
const s2gCycle = (env, ms = Date.now()) => {   // "YYYY-MM-DD" of the current billing month's first day (UTC)
  const d = new Date(ms), day = Math.min(28, Math.max(1, Number(env.SMTP2GO_CYCLE_DAY || 1)));
  let y = d.getUTCFullYear(), m = d.getUTCMonth();
  if (d.getUTCDate() < day) { m -= 1; if (m < 0) { m = 11; y -= 1; } }
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};
const S2G_BCC = 99;                                                      // SMTP2GO: up to 100 per to / bcc list
const s2gCost = to => Array.isArray(to) ? to.length + Math.ceil(to.length / S2G_BCC) : 1;
// One SMTP2GO API call per <= 99 recipients (a list goes as Bcc). It answers 200 even when a message failed,
// so data.failed / data.failures is checked too.
async function smtp2goSend(env, to, subject, text, opts = {}) {
  const from = String(env.RESEND_FROM), list = Array.isArray(to) ? to : [to];
  const go = typeof env.SMTP2GO_FETCH === "function" ? env.SMTP2GO_FETCH : fetch;   // tests: fake SMTP2GO
  for (let i = 0; i < list.length; i += S2G_BCC) {
    const part = list.slice(i, i + S2G_BCC);
    const body = JSON.stringify({ sender: `${env.MAIL_FROM_NAME || "LOCKqz"} <${from}>`, ...(Array.isArray(to) ? { to: [from], bcc: part } : { to: part }),
      subject, text_body: String(text || ""), ...(opts.html ? { html_body: opts.html } : {}),
      ...(opts.replyTo ? { custom_headers: [{ header: "Reply-To", value: String(opts.replyTo) }] } : {}), fastaccept: false });
    const r = await go("https://api.smtp2go.com/v3/email/send", { method: "POST", headers: { "Content-Type": "application/json", "X-Smtp2go-Api-Key": String(env.SMTP2GO_API_KEY).trim() }, body });
    let j = null, t = ""; try { t = await r.text(); j = JSON.parse(t); } catch {}
    const d = (j && j.data) || {};
    if (!r.ok || Number(d.failed || 0) > 0 || (Array.isArray(d.failures) && d.failures.length) || d.error || !(Number(d.succeeded || 0) > 0)) {
      const e = new Error(`smtp2go ${r.status} ${String(d.error || (d.failures && d.failures[0]) || t).slice(0, 200)}`); e.smtp2go = r.status; throw e; }
  }
  return true;
}
// ---- Mailjet (18 Nov 2026): the third sender From lockqz.com, after Resend and SMTP2GO; same From and switches.
// On when MAILJET_API_KEY + MAILJET_SECRET_KEY (Pages secrets) and RESEND_FROM exist. Free plan: 200 a day
// (MAILJET_DAILY_MAX) and 6,000 a calendar month (MAILJET_MONTHLY_MAX). Send API v3.1: up to 50 messages per call;
// every recipient of a list gets their own message (their address alone in To).
const mailjetOn = env => !!(env.MAILJET_API_KEY && env.MAILJET_SECRET_KEY && env.RESEND_FROM);
const mjDayMax = env => Math.max(1, Number(env.MAILJET_DAILY_MAX || 200));
const mjMonthMax = env => Math.max(1, Number(env.MAILJET_MONTHLY_MAX || 6000));
const mjMonth = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 7) + "-01";
const MJ_PER_CALL = 50;
const mjCost = to => Array.isArray(to) ? to.length : 1;
async function mailjetSend(env, to, subject, text, opts = {}) {
  const from = String(env.RESEND_FROM), list = Array.isArray(to) ? to : [to];
  const go = typeof env.MAILJET_FETCH === "function" ? env.MAILJET_FETCH : fetch;   // tests: fake Mailjet
  const auth = "Basic " + btoa(String(env.MAILJET_API_KEY).trim() + ":" + String(env.MAILJET_SECRET_KEY).trim());
  for (let i = 0; i < list.length; i += MJ_PER_CALL) {
    const body = JSON.stringify({ Messages: list.slice(i, i + MJ_PER_CALL).map(a => ({ From: { Email: from, Name: env.MAIL_FROM_NAME || "LOCKqz" }, To: [{ Email: String(a) }],
      Subject: subject, TextPart: String(text || ""), ...(opts.html ? { HTMLPart: opts.html } : {}), ...(opts.replyTo ? { ReplyTo: { Email: String(opts.replyTo) } } : {}) })) });
    const r = await go("https://api.mailjet.com/v3.1/send", { method: "POST", headers: { "Content-Type": "application/json", Authorization: auth }, body });
    let j = null, t = ""; try { t = await r.text(); j = JSON.parse(t); } catch {}
    const ms = (j && Array.isArray(j.Messages)) ? j.Messages : [];
    if (!r.ok || !ms.length || ms.some(m => m.Status !== "success")) {
      const bad = ms.find(m => m.Status !== "success");
      const e = new Error(`mailjet ${r.status} ${String((bad && bad.Errors && bad.Errors[0] && bad.Errors[0].ErrorMessage) || (j && j.ErrorMessage) || t).slice(0, 200)}`); e.mailjet = r.status; throw e; }
  }
  return true;
}
const ownOn = env => resendOn(env) || smtp2goOn(env) || mailjetOn(env);                   // any sender From lockqz.com
const mailOn = env => sesOn(env) || ownOn(env) || typeof env.MAIL_SINK === "function" || !!(env.MAIL_USER && env.MAIL_APP_PASSWORD);
const gmailOn = env => typeof env.MAIL_SINK === "function" || !!(env.MAIL_USER && env.MAIL_APP_PASSWORD);

// ---- Email templates (27 Oct 2026): text + HTML, the LOCKqz look (cardinal header, logo, 560px) ----
const SITE_URL = "https://lockqz.com", DASH_URL = "https://professor.lockqz.com", BS_URL = "https://brightspace.usc.edu";
// Links inside emails (2 Nov 2026): mail filters put mail linking to the brand-new lockqz.com in spam, so
// emails link through the older lockqz.pages.dev addresses, which forward every page to lockqz.com.
// MAIL_LINKS_COM = "1" (wrangler.toml) puts the lockqz.com links back once the domain has a reputation.
const mailLinks = (env, t) => t == null || String(env.MAIL_LINKS_COM || "") === "1" ? t
  : String(t).replace(/https:\/\/professor\.lockqz\.com/g, "https://prof.lockqz.pages.dev").replace(/https:\/\/(?:www\.)?lockqz\.com/g, "https://lockqz.pages.dev");
const LOGO_URL = SITE_URL + "/icon-white.png";   // white lock: readable on the red email header
// Chrome Web Store listing: filled in when it is live (until then the dashboard links the extension package).
const EXT_STORE_URL = "https://chromewebstore.google.com/detail/bidlfpkdggdpmfbfkpjcnbjhfkfligkk";
const hesc = v => String(v == null ? "" : v).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const mailBtn = (href, label) => `<a href="${hesc(href)}" style="display:inline-block;background:#990000;color:#ffffff;text-decoration:none;font-weight:700;padding:11px 18px;border-radius:8px;font-size:15px">${hesc(label)}</a>`;
const mailWrap = (bodyHtml, footer = "") => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;padding:0;background:#f6f5f2;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#1a1a1a">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f5f2"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:14px;border:1px solid #e6e3dc">
<tr><td style="background:#990000;border-radius:14px 14px 0 0;padding:14px 22px"><img src="${LOGO_URL}" width="28" height="28" alt="" style="vertical-align:middle;border:0"><span style="color:#ffffff;font-size:19px;font-weight:700;vertical-align:middle;margin-left:10px;letter-spacing:-.01em">LOCKqz</span></td></tr>
<tr><td style="padding:22px 24px 8px;font-size:15px;line-height:1.55">${bodyHtml}</td></tr>
${footer ? `<tr><td style="padding:12px 24px 16px;border-top:1px solid #e6e3dc;font-size:12px;line-height:1.5;color:#8a877f">${footer}</td></tr>` : ""}
</table></td></tr></table></body></html>`;
const P = t => `<p style="margin:0 0 14px">${t}</p>`;
// Every LOCKqz email gets the branded look (29 Oct 2026): a plain-text email is turned into the same HTML
// (red header + logo, white card, red buttons, signature). A line ending in a LOCKqz / Brightspace / Chrome Web Store
// link becomes a button; a 6-digit code becomes a big code box; "LOCKqz" alone at the end becomes the signature.
const autoBtn = u => /chromewebstore\.google\.com/.test(u) ? "Add LOCKqz to Chrome" : /renew=off/.test(u) ? "Stop these emails"
  : /lockqz\.(?:pages\.dev|com)\/pay\b/.test(u) ? "Open your pay page" : /^https:\/\/(?:prof\.lockqz\.pages\.dev|professor\.lockqz\.com)/.test(u) ? "Open your dashboard"
  : /brightspace\.usc\.edu/.test(u) ? "Open Brightspace" : /^https:\/\/lockqz\.(?:pages\.dev|com)\/?$/.test(u) ? "Open LOCKqz" : "";
const linkify = l => String(l).split(/(https?:\/\/[^\s<>"]+)/).map((x, i) => i % 2 ? `<a href="${hesc(x)}" style="color:#990000">${hesc(x)}</a>` : hesc(x)).join("");
function autoHtml(text, { sign = true } = {}) {
  const paras = String(text == null ? "" : text).replace(/\r/g, "").split(/\n{2,}/).map(x => x.trim()).filter(Boolean);
  if (paras.length && /^(?:—\s*)?LOCKqz$|^Respectfully,\nThe LOCKqz Team$/.test(paras[paras.length - 1])) paras.pop();
  const body = paras.map(p => {
    const code = p.match(/^Your LOCKqz (?:sign-in |sign-up |password reset )?code is (\d{6})$/);
    if (code) return `<p style="margin:0 0 6px">Your LOCKqz code:</p><p style="margin:0 0 16px"><span style="display:inline-block;font-size:30px;font-weight:700;letter-spacing:6px;background:#f6f5f2;border:1px solid #e6e3dc;border-radius:10px;padding:10px 18px;color:#111">${code[1]}</span></p>`;
    return P(p.split("\n").map(l => { const m = l.match(/^(.*?)(https?:\/\/\S+?)[.,]?\s*$/), lab = m && autoBtn(m[2]);
      if (!lab) return linkify(l);
      const pre = m[1].replace(/[\s:—-]+$/, "");
      return (pre ? hesc(pre) + "<br>" : "") + `<span style="display:inline-block;margin:6px 0">${mailBtn(m[2], lab)}</span>`; }).join("<br>"));
  }).join("");
  return mailWrap(body + (sign ? P("Respectfully,<br>The LOCKqz Team") : ""));
}
const mailWhen = iso => { const t = iso ? Date.parse(iso) : NaN; if (isNaN(t)) return "";
  try { return new Date(t).toLocaleString("en-US", { timeZone: "America/Los_Angeles", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + " PT"; } catch { return new Date(t).toISOString(); } };
// "Duke Bristow", "Bristow, Duke", "Dr. Duke Bristow, PhD", "Duke Bristow Jr." -> "Bristow" (for "Professor Bristow").
const NAME_EXTRA = /^(jr|sr|ii|iii|iv|phd|ph\.?d|md|mba|jd|esq|dr|prof|professor)\.?$/i;
const lastName = n => { let t = String(n || "").trim(); const m = t.match(/^([^,]+),\s*(.+)$/);
  if (m && !NAME_EXTRA.test(m[2].trim())) t = m[2] + " " + m[1];
  const w = t.split(/[\s,]+/).filter(x => x && !NAME_EXTRA.test(x)); if (!w.length) return "";
  let i = w.length - 1; while (i > 1 && /^(van|von|de|del|della|der|den|di|da|du|le|la|st\.?)$/i.test(w[i - 1])) i--;   // "Van Dyke", "de la Cruz"
  return w.slice(i).join(" "); };
// USC Brightspace's offering code ("20263_14792" = term_section) means nothing to a student: the course code is
// the start of the name ("20263_14792 BUAD-306: Business Finance" -> "BUAD-306").
const isOuCode = code => /^\d+_\d+$/.test(String(code || "").trim());
const courseCode = c => { const raw = String(c && c.code || "").trim(); if (raw && !isOuCode(raw)) return raw;
  const m = String(c && c.name || "").replace(/^\d+_\S+\s*/, "").trim().match(/^([A-Z]{2,6}[- ]?\d{2,4}[A-Z]{0,2})\s*:/); return m ? m[1] : ""; };
const courseLabel = c => { const name = String(c && c.name || "").replace(/^\d+_\S+\s*/, "").trim(), code = isOuCode(c && c.code) ? "" : String(c && c.code || "").trim();
  return code && name && !name.toLowerCase().startsWith(code.toLowerCase()) ? `${code} \u2013 ${name}` : (name || code || "your class"); };
// Student install steps. fee: "$200 by Zelle, or $210 by card or Venmo" while the semester fee is on, else null.
// lockqz.com shows the steps for the computer it is opened on (Mac command or installer, Microsoft Store, Linux, Android).
// The Brightspace address the emails below name: the school's own (setting BS_URL) while one is being written.
// The emails are built in one go (no waiting inside), so two requests never see each other's address.
let BS_CUR = BS_URL;
const stepsTxt = fee => `1. Install LOCKqz on your computer: ${SITE_URL} \u2014 follow the steps there (about one minute).\n${fee ? `2. Pay for this semester when LOCKqz asks: ${fee}.\n3.` : "2."} Open Brightspace once: ${BS_CUR} \u2014 LOCKqz will tell you it's ready.\n\n${fee ? "Nothing else to do this semester." : "Nothing else to do, ever."}\n\nOn exam day: open the exam in Brightspace like normal. LOCKqz enters the password for you.`;
const stepsHtml = fee => `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 16px"><tr><td style="padding:6px 0;font-size:15px"><b>1.</b> ${mailBtn(SITE_URL, "Install LOCKqz")} <span style="color:#5c5952">on your computer \u2014 follow the steps there (about one minute).</span></td></tr>
${fee ? `<tr><td style="padding:6px 0;font-size:15px"><b>2.</b> Pay for this semester when LOCKqz asks: ${hesc(fee)}.</td></tr>\n` : ""}<tr><td style="padding:6px 0;font-size:15px"><b>${fee ? 3 : 2}.</b> ${mailBtn(BS_CUR, "Open Brightspace")} <span style="color:#5c5952">once \u2014 LOCKqz will tell you it's ready.</span></td></tr></table>
${P(`<b>${fee ? "Nothing else to do this semester." : "Nothing else to do, ever."}</b>`)}${P("<b>On exam day:</b> open the exam in Brightspace like normal. LOCKqz enters the password for you.")}`;
const signTxt = (prof, course) => `Respectfully,\n${prof ? `Professor ${prof}\n` : ""}${course}`;
const signHtml = (prof, course) => P(`Respectfully,<br>${prof ? `Professor ${hesc(prof)}<br>` : ""}<span style="color:#5c5952">${hesc(course)}</span>`);
const studentFooter = last => `Sent by LOCKqz on behalf of ${last ? `Professor ${hesc(last)}` : "your professor"}. Replies go to your professor. <a href="${SITE_URL}/privacy" style="color:#8a877f">lockqz.com/privacy</a>`;
// "Free for you" line for fee-exempt professors (FEE_EXEMPT): a soft box in the LOCKqz colours.
const FREE_HTML = `<p style="margin:0 0 14px"><span style="display:inline-block;background:#fbeaea;border:1px solid #f0caca;color:#990000;font-weight:700;border-radius:8px;padding:8px 12px">LOCKqz is free for you.</span></p>`;
const MAIL0 = {
  // To a professor you invite (admin page, Email it). link = the one-time sign-up link.
  // last = the professor's last name ("Hi Professor Bristow,"); free = fee-exempt (FEE_EXEMPT) -> "free for you".
  invite({ link, storeUrl, last, free, gate }) {
    const live = gate !== false;   // REQUIRE_GATE off: nothing has to stay open on exam day
    const store = storeUrl || EXT_STORE_URL || (SITE_URL + "/download/lockqz-prof-chromium.zip");
    const hi = last ? `Hi Professor ${last},` : "Hi,";
    const subject = last ? `Professor ${last}, your LOCKqz account is ready` : "Your LOCKqz professor account";
    const FREE = "LOCKqz is free for you.";
    const text = `${hi}\n\n${free ? FREE + " It" : "LOCKqz"} blocks AI on students' computers during your Brightspace exams and turns it back on when they submit.\n\n1. Create your account (this link works once): ${link}\n2. Add LOCKqz to Chrome: ${store} \u2014 click Add to Chrome, then Add extension. If Chrome says Proceed with caution, click Continue to install.\n3. Open Brightspace: ${BS_CUR} \u2014 sign in as usual. Every exam is protected automatically.${live ? "\n\nOn exam day, keep Chrome open until the exam ends." : ""}\n\nRespectfully,\nThe LOCKqz Team`;
    const row = (n, btn, rest) => `<tr><td style="padding:6px 0;font-size:15px"><b>${n}.</b> ${btn} <span style="color:#5c5952">${rest}</span></td></tr>`;
    const html = mailWrap(P(hesc(hi)) + (free ? FREE_HTML : "") +
      P("LOCKqz blocks AI on students' computers during your Brightspace exams and turns it back on when they submit.") +
      `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 16px">` +
      row(1, mailBtn(link, "Create your account"), "\u2014 this link works once.") +
      row(2, mailBtn(store, "Add LOCKqz to Chrome"), "\u2014 click <b>Add to Chrome</b>, then <b>Add extension</b>. If Chrome says <b>Proceed with caution</b>, click <b>Continue to install</b>.") +
      row(3, mailBtn(BS_CUR, "Open Brightspace"), "and sign in as usual. Every exam is protected automatically.") + `</table>` +
      (live ? P("<b>On exam day, keep Chrome open</b> until the exam ends.") : "") +
      P("Respectfully,<br>The LOCKqz Team"));
    return { subject, text, html };
  },
  // To the professor, right after sign-up.
  welcome({ last, storeUrl, free, pay, gate }) {
    const live = gate !== false;
    const store = storeUrl || EXT_STORE_URL || (SITE_URL + "/download/lockqz-prof-chromium.zip");
    // pay: the account is not active yet (no invite date, not fee-exempt): activating comes first.
    const n0 = pay ? 1 : 0;
    const subject = `Welcome to LOCKqz \u2014 ${pay ? 3 : 2} steps and you're done`;
    const text = `${last ? `Hi Professor ${last},` : "Hi,"}\n\nYour LOCKqz account is ready.${free ? " LOCKqz is free for you." : ""} ${pay ? "Three steps:" : "Two steps, about one minute:"}\n\n${pay ? `1. Activate LOCKqz on your dashboard: ${DASH_URL}\n` : ""}${1 + n0}. Add LOCKqz to Chrome: ${store} \u2014 click Add to Chrome, then Add extension. If Chrome says Proceed with caution, click Continue to install.\n${2 + n0}. Open Brightspace: ${BS_CUR} \u2014 and sign in as usual. Your classes appear on your LOCKqz dashboard within a minute.\n\nFrom then on LOCKqz protects every exam in every class automatically. You never set a password.\n\n${live ? "On exam day: keep Chrome open and signed in to Brightspace on a computer that's on, until the exam ends. If Chrome is closed, students wait at the start of the exam until you open it.\n\n" : ""}When your classes appear, click Email students on each class so students install LOCKqz before the first exam.\n\nDashboard: ${DASH_URL}\n\nRespectfully,\nThe LOCKqz Team`;
    const html = mailWrap(P(last ? `Hi Professor ${hesc(last)},` : "Hi,") + (free ? FREE_HTML : "") + P(`Your LOCKqz account is ready. ${pay ? "Three steps:" : "Two steps, about one minute:"}`) +
      `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 16px">${pay ? `<tr><td style="padding:6px 0;font-size:15px"><b>1.</b> ${mailBtn(DASH_URL, "Activate LOCKqz")} <span style="color:#5c5952">on your dashboard.</span></td></tr>` : ""}<tr><td style="padding:6px 0;font-size:15px"><b>${1 + n0}.</b> ${mailBtn(store, "Add LOCKqz to Chrome")} <span style="color:#5c5952">\u2014 click <b>Add to Chrome</b>, then <b>Add extension</b>. If Chrome says <b>Proceed with caution</b>, click <b>Continue to install</b>.</span></td></tr>
<tr><td style="padding:6px 0;font-size:15px"><b>${2 + n0}.</b> ${mailBtn(BS_CUR, "Open Brightspace")} <span style="color:#5c5952">and sign in as usual. Your classes appear on your LOCKqz dashboard within a minute.</span></td></tr></table>` +
      P("From then on LOCKqz protects every exam in every class automatically. You never set a password.") +
      (live ? P("<b>On exam day: keep Chrome open and signed in to Brightspace</b> on a computer that's on, until the exam ends. If Chrome is closed, students wait at the start of the exam until you open it.") : "") +
      P("When your classes appear, click <b>Email students</b> on each class so students install LOCKqz before the first exam.") +
      P(`Dashboard: <a href="${DASH_URL}" style="color:#990000">professor.lockqz.com</a>`) + P("Respectfully,<br>The LOCKqz Team"));
    return { subject, text, html };
  },
  // To the class (kind "all"): install before the first exam.
  student({ course, code, prof, last, firstExam, fee }) {
    const label = courseLabel({ name: course, code });
    const subject = `${courseCode({ name: course, code }) || label}: install LOCKqz before your first exam`;
    const ex = firstExam && firstExam.name ? `First exam: ${firstExam.name}${firstExam.start_date ? ", " + mailWhen(firstExam.start_date) : ""}.` : "";
    const text = `Hi,\n\n${label} uses LOCKqz for exams. LOCKqz blocks AI tools on your computer only while an exam is open and turns them back on when you submit. Your notes, files and the rest of the web stay available. No camera, no microphone, no recording.\n\n${fee ? "Install it and pay before the exam. Without both, the exam will not open." : "Install it before the exam. If LOCKqz is not installed, the exam will not open."}\n\n${stepsTxt(fee)}\n\n${ex ? ex + "\n\n" : ""}${signTxt(prof, label)}\n\n--\nSent by LOCKqz on behalf of ${last ? `Professor ${last}` : "your professor"}. Replies go to your professor. ${SITE_URL}/privacy`;
    const html = mailWrap(P("Hi,") + P(`<b>${hesc(label)}</b> uses LOCKqz for exams. LOCKqz blocks AI tools on your computer only while an exam is open and turns them back on when you submit. Your notes, files and the rest of the web stay available. No camera, no microphone, no recording.`) +
      P(fee ? "<b>Install it and pay before the exam.</b> Without both, the exam will not open." : "<b>Install it before the exam.</b> If LOCKqz is not installed, the exam will not open.") + stepsHtml(fee) + (ex ? P(`<b>${hesc(ex)}</b>`) : "") + signHtml(prof, label), studentFooter(last));
    return { subject, text, html };
  },
  // To the students who have not installed (kind "missing", and the automatic 48 h / 3 h reminders).
  // unpaid: LOCKqz is installed on a confirmed computer but this term's fee is not paid.
  reminder({ course, code, prof, last, exam, when, start_date, unpaid, fee }) {
    const label = courseLabel({ name: course, code }), date = mailWhen(start_date);
    if (unpaid) {
      const PAYLINE = `LOCKqz is installed but your semester fee is not paid \u2014 pay at ${SITE_URL}/pay before the exam.`;
      const subject = `Reminder: ${exam}${date ? " on " + date : ""} \u2014 your LOCKqz fee is not paid`;
      const text = `Hi,\n\n${exam} for ${label} is ${when}.\n\n${PAYLINE}\n\n${signTxt(prof, label)}\n\n--\nSent by LOCKqz on behalf of ${last ? `Professor ${last}` : "your professor"}. Replies go to your professor. ${SITE_URL}/privacy`;
      const html = mailWrap(P("Hi,") + P(`<b>${hesc(exam)}</b> for ${hesc(label)} is <b>${hesc(when)}</b>.`) + P(`<b>LOCKqz is installed but your semester fee is not paid</b> \u2014 pay at <a href="${SITE_URL}/pay" style="color:#990000">lockqz.com/pay</a> before the exam.`) + signHtml(prof, label), studentFooter(last));
      return { subject, text, html };
    }
    const subject = `Reminder: install LOCKqz before ${exam}${date ? " on " + date : ""}`;
    const text = `Hi,\n\nLOCKqz is not installed on your computer yet, and ${exam} for ${label} is ${when}. Without it the exam will not open.\n\n${stepsTxt(fee)}\n\n${signTxt(prof, label)}\n\n--\nSent by LOCKqz on behalf of ${last ? `Professor ${last}` : "your professor"}. Replies go to your professor. ${SITE_URL}/privacy`;
    const html = mailWrap(P("Hi,") + P(`<b>LOCKqz is not installed on your computer yet</b>, and <b>${hesc(exam)}</b> for ${hesc(label)} is <b>${hesc(when)}</b>. Without it the exam will not open.`) + stepsHtml(fee) + signHtml(prof, label), studentFooter(last));
    return { subject, text, html };
  },
  // To a professor who never added the LOCKqz extension, once, when a protected exam is within a day.
  install({ exam, when, storeUrl, gate }) {
    const live = gate !== false;
    const store = storeUrl || EXT_STORE_URL || (SITE_URL + "/download/lockqz-prof-chromium.zip");
    const subject = `${exam} is ${when} \u2014 add LOCKqz to Chrome`;
    const text = `${exam} is ${when} and protected by LOCKqz, but LOCKqz isn't in your Chrome yet.\n\n1. Add LOCKqz to Chrome: ${store}\n   Click Add to Chrome, then Add extension. If Chrome says Proceed with caution, click Continue to install.\n2. Open Brightspace in Chrome and sign in.${live ? "\n3. On exam day, keep Chrome open until the exam ends.\n\nWithout it, students wait at the start of the exam." : ""}\n\nRespectfully,\nThe LOCKqz Team`;
    const html = mailWrap(P(`<b>${hesc(exam)}</b> is ${hesc(when)} and protected by LOCKqz, but LOCKqz isn't in your Chrome yet.`) +
      `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 16px"><tr><td style="padding:6px 0;font-size:15px"><b>1.</b> ${mailBtn(store, "Add LOCKqz to Chrome")} <span style="color:#5c5952">\u2014 click <b>Add to Chrome</b>, then <b>Add extension</b>. If Chrome says <b>Proceed with caution</b>, click <b>Continue to install</b>.</span></td></tr>
<tr><td style="padding:6px 0;font-size:15px"><b>2.</b> Open Brightspace in Chrome and sign in.</td></tr>${live ? `<tr><td style="padding:6px 0;font-size:15px"><b>3.</b> On exam day, keep Chrome open until the exam ends.</td></tr>` : ""}</table>` +
      (live ? P("Without it, students wait at the start of the exam.") : "") + P("Respectfully,<br>The LOCKqz Team"));
    return { subject, text, html };
  },
  // To the professor, ~70 min before an exam, when the extension has not checked in for 6 h.
  checkin({ exam }) {
    const subject = `${exam} starts in about an hour \u2014 open Chrome`;
    const text = `${exam} starts in about an hour, and LOCKqz hasn't heard from Chrome today.\n\nOpen Chrome on a computer that's on, sign in to Brightspace, and keep it open until the exam ends. LOCKqz runs the exam from there. If Chrome is closed, students wait at the start of the exam until you open it.\n\nRespectfully,\nThe LOCKqz Team`;
    const html = mailWrap(P(`<b>${hesc(exam)}</b> starts in about an hour, and LOCKqz hasn't heard from Chrome today.`) + P("<b>Open Chrome</b> on a computer that's on, sign in to Brightspace, and keep it open until the exam ends. LOCKqz runs the exam from there. If Chrome is closed, students wait at the start of the exam until you open it.") + P("Respectfully,<br>The LOCKqz Team"));
    return { subject, text, html };
  },
};
// "in N days" / "tomorrow" / "in 3 hours" for the reminder.
const inWords = ms => { const h = ms / 3600000; if (h <= 1.5) return "in about an hour"; if (h < 24) return `in ${Math.round(h)} hours`; const d = Math.round(h / 24); return d <= 1 ? "tomorrow" : `in ${d} days`; };
// ONE Gmail account sends everything LOCKqz sends, and Gmail allows 500 recipients per rolling 24 h. Every
// send is counted in one place (mailOut: hour buckets in mail_sent, ou '_all'). Automatic mail (reminders,
// check-ins, welcome, renewal notices) stops at MAIL_AUTO_MAX; essential mail (sign-in codes, receipts, pay
// links, payment notices, a student waiting at a gate) may go up to MAIL_HARD_MAX. So however much automatic
// mail goes out, at least MAIL_HARD_MAX - MAIL_AUTO_MAX (230) sends a day stay free for sign-in codes.
// Professors email their own students from their OWN mailbox (dashboard: Email students = their mail app).
const MAIL_HARD_MAX = 480, MAIL_AUTO_MAX = 250, MAIL_BATCH = 90;   // Gmail: at most 100 recipients per message

export async function onRequest(context) {
  const { request, env } = context;
  const MAIL = new Proxy(MAIL0, { get: (t, k) => typeof t[k] === "function" ? (...a) => { BS_CUR = String(env.BS_URL || BS_URL); try { return t[k](...a); } finally { BS_CUR = BS_URL; } } : t[k] });
  const STALE_MS = staleMsFor(env);
  const url = new URL(request.url);
  const p = url.pathname.replace(/^\/api/, "") || "/";
  const db = env.DB;
  const cacheBase = async () => { const k = String(env.ROT_SECRET || env.TEACHER_KEY || "");
    if (CACHE_TAG.s !== k) CACHE_TAG = { s: k, t: (await sha256hex(enc.encode("lqz-cache:" + k))).slice(0, 32) };
    return url.origin + "/" + CACHE_TAG.t; };
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  // One API, one set of secrets (25 Oct 2026): the other LOCKqz *.pages.dev addresses (prof., the old
  // lockdownqz ones, per-deploy preview hosts) run in Cloudflare environments that do not carry the main
  // site's secrets (email codes, signing), so they forward every API call to the main site instead of
  // answering with weaker rules. The dashboard and Sync panel call the main site directly; only old
  // installs and old Sync bookmarks come through here.
  const MAIN = String(env.API_HOST || "lockqz.pages.dev").toLowerCase();
  // lockqz.com is the same Pages production as the main site (same database, same secrets), so it answers by
  // itself: one request instead of two for every call from a LOCKqz page or the professor extension, no extra
  // hop, and each visitor counted by their own address. Only the hosts named in API_DIRECT, and only where the
  // secrets are present.
  const DIRECT = String(env.API_DIRECT || "").toLowerCase().split(/[\s,]+/).filter(Boolean).includes(url.hostname.toLowerCase())
    && !!(env.DB && env.ROT_SECRET && env.MAIL_USER && env.MAIL_APP_PASSWORD) && String(env.REQUIRE_SIGNED || "").trim() === "1";
  if (!DIRECT && url.hostname.toLowerCase() !== MAIN && /(\.pages\.dev|(^|\.)lockqz\.com)$/i.test(url.hostname) && String(env.NO_API_PROXY || "") !== "1") {
    const h = new Headers(request.headers); h.delete("host");
    const init = { method: request.method, headers: h, redirect: "manual" };
    if (request.method !== "GET" && request.method !== "HEAD") init.body = await request.arrayBuffer();
    try { const res = await fetch("https://" + MAIN + url.pathname + url.search, init);
      // Cloudflare shows its own error page for a forwarded 502/504; the JSON answer must reach the page.
      return res.status === 502 || res.status === 504 ? new Response(res.body, { status: 503, headers: res.headers }) : res; }
    catch (e) { return json({ error: "LOCKqz is not reachable right now - try again in a minute" }, 502); }
  }
  const raw = request.method === "POST" ? new Uint8Array(await request.arrayBuffer()) : new Uint8Array(0);
  let body = {};
  if (raw.length) { try { body = JSON.parse(new TextDecoder().decode(raw)); } catch { body = {}; } }
  if (!body || typeof body !== "object" || Array.isArray(body)) body = {};
  const strict = String(env.REQUIRE_SIGNED || "").trim() === "1";
  const PEPPER = String(env.PW_PEPPER || "");
  const codesOn = mailOn(env);
  const denied = (v, extra = {}) => json({ error: "unauthorized device", why: v.why, server_time: unixNow(), ...extra }, 401);

  // ---- who is calling? admin (master key) | teacher (session token) | nobody ----
  const hdr = (request.headers.get("X-LOCKqz-Teacher") || "").trim();
  const adminKey = (env.TEACHER_KEY || "").trim();
  let me = null;                                   // { id, email, name, admin }
  if (hdr && adminKey && sameHex(hdr, adminKey)) me = { id:"admin", email:(env.ADMIN_EMAIL||"admin").toLowerCase(), name:"Admin", admin:true, verified:true, active:true };
  else {
    const syncKey = (request.headers.get("X-LOCKqz-Sync") || "").trim();
    const t = hdr ? await db.prepare("SELECT id,email,name,role,active_until,verified,bs_user_id,vouched FROM teachers WHERE token=?").bind(hdr).first().catch(()=>null)
          : syncKey ? await db.prepare("SELECT id,email,name,role,active_until,verified,bs_user_id,vouched FROM teachers WHERE sync_key=?").bind(syncKey).first().catch(()=>null) : null;
    const trial = !!t && isExempt(env, t.email) && (Number(t.vouched) === 1 || t.verified === 1);
    const free = !!t && profFree(env) && (Number(t.vouched) === 1 || t.verified === 1);
    if (t) me = { id:t.id, email:t.email, name:t.name, admin: t.role === "admin", trial, verified: t.role === "admin" || t.verified === 1, active: t.role === "admin" || trial || free || (!!t.active_until && t.active_until >= laToday()), active_until: t.active_until||null, bs_user_id: t.bs_user_id||null, vouched: t.role === "admin" || Number(t.vouched) === 1 || t.verified === 1 };
  }
  const clientIp = request.headers.get("CF-Connecting-IP") || "?";
  // Room for one more of a busy public step from this address this hour? One counter row per address per hour
  // (table rl): the count costs one row however many people do the same step in that hour, and a refused call
  // writes nothing. Sized for a whole lecture hall behind one campus address. A database hiccup never blocks.
  const ipRoom = async (kind, perHour) => {
    try { return !!(await db.prepare("INSERT INTO rl (k,n,at) VALUES (?,1,?) ON CONFLICT(k) DO UPDATE SET n=n+1 WHERE n<? RETURNING n")
      .bind(`${kind}|${clientIp}|${Math.floor(Date.now() / 3600000)}`, now(), perHour).first()); }
    catch (e) { if (WRITE_CAP(e)) throw e; return true; }
  };
  const IP_REG = 3000, IP_PAY_OPEN = 3000, IP_PAY_CARD = 2000, IP_PAY_CODE = 2000, IP_CODES = 1000, IP_SIGNUP = 1000, IP_SUPPORT = 500, IP_BANK = 1000;
  // The sync key (in the bookmarklet URL, readable by any script on the Brightspace page) authorizes
  // ONLY the Brightspace-connector endpoints. Account management needs the real session token.
  const viaSyncKey = !!(request.headers.get("X-LOCKqz-Sync") || "").trim() && !(hdr && adminKey && sameHex(hdr, adminKey)) && !(hdr);
  // Not /bs (every class list with student emails: FERPA) and not /synckey (would let a leaked key rotate
  // itself and lock the professor's real bookmark out): the Sync tab never calls either; the dashboard
  // uses the session token.
  const SYNC_OK = new Set(["/sync","/sync-state","/sync-result","/protect","/class","/gate","/rotating","/rotated","/submitted","/live","/me","/ext-seen","/ext-status"]);
  const teacher = () => !!me;
  const mine = (col="teacher_id") => me.admin ? { sql:"1=1", args:[] } : { sql:`${col}=?`, args:[me.id] };
  // Only the INSTRUCTOR of a course (named Instructor on a roster an admin or verified professor synced)
  // may act on it. TAs NEVER qualify -- a TA could otherwise reach the other classes they are in.
  // The admin is the sole exception, handled by me.admin at each call site.
  const EMAIL = String(me && me.email || "").toLowerCase();
  // C4: instructor role names (schools name them differently). A name that also says assistant, TA, grader, aide,
  // student ... is that person's, never an instructor's ("Teacher Assistant", "Assistant Instructor", "Instructor (TA)",
  // "Student Teacher", "Graduate Student Instructor"): such a person takes quizzes with LOCKqz like everyone else.
  const NOT_PROF_WORDS = ["ssistant", "rader", "aide", "uilder", "esigner", "bserver", "uditor", "uest", "earner", "tudent", "ellow", "entor", "elper"];
  const TA_TOKEN_SQL = "(' ' || replace(replace(replace(replace(replace(lower(r.role),'(',' '),')',' '),'.',''),'-',' '),'/',' ') || ' ') LIKE '% ta %'";
  const INSTR_SQL = "((r.role LIKE '%nstructor%' OR r.role LIKE '%rofessor%' OR r.role LIKE '%aculty%' OR r.role LIKE '%eacher%' OR r.role LIKE '%ecturer%' OR r.role LIKE '%utor%' OR r.role LIKE '%ourse Leader%')"
    + NOT_PROF_WORDS.map(w => ` AND r.role NOT LIKE '%${w}%'`).join("") + ` AND NOT (${TA_TOKEN_SQL}))`;
  // A roster row r is TRUSTED when an admin or a verified professor has synced that course.
  // (teacher_id 'admin' = a sync made with the master key; real account ids never look like that.)
  const TRUSTED_TC = "EXISTS (SELECT 1 FROM teacher_courses tct LEFT JOIN teachers tet ON tet.id=tct.teacher_id WHERE tct.ou=r.ou AND (tct.teacher_id='admin' OR tet.role='admin' OR tet.verified=1))";
  // Professor accounts are for instructors: an email that a synced class list names only as a student or TA (never
  // as an instructor) cannot make one by itself (emailed code or Google). An admin invite still can.
  // A professor's name from a trusted class list ("Bristow, Duke" -> "Duke Bristow"), for one who never typed it:
  // the dashboard header and every email then say "Professor Bristow", never the email address.
  const rosterName = async em => {
    const r = await db.prepare(`SELECT r.name FROM roster r WHERE r.email=? AND ${INSTR_SQL} AND ${TRUSTED_TC} AND TRIM(COALESCE(r.name,''))<>'' LIMIT 1`).bind(String(em || "").toLowerCase()).first().catch(() => null);
    const n = String(r?.name || "").trim(), m = n.match(/^([^,]+),\s*(.+)$/);
    return n ? (m ? m[2].trim() + " " + m[1].trim() : n).slice(0, 100) : null;
  };
  const profName = async (name, em) => String(name || "").trim() || await rosterName(em) || "";
  const STUDENT_EMAIL_MSG = "This email is on a class list as a student or TA. Professor accounts are for instructors. Students get LOCKqz at lockqz.com.";
  const lockedOnly = async em => !!(await db.prepare(`SELECT 1 FROM roster r WHERE r.email=? AND TRIM(COALESCE(r.role,''))<>'' AND NOT ${INSTR_SQL} AND ${TRUSTED_TC} LIMIT 1`).bind(em).first())
    && !(await db.prepare(`SELECT 1 FROM roster r WHERE r.email=? AND ${INSTR_SQL} AND ${TRUSTED_TC} LIMIT 1`).bind(em).first());
  // Roles LOCKqz locks during quizzes: everyone except the course's instructors (Learners and TAs).
  const INSTR_WORD_RE = /nstructor|rofessor|aculty|eacher|ecturer|utor|ourse leader/i;
  const NOT_PROF_RE = /assistant|(^|[\s(\/-])t\.?a\.?($|[\s)\/-])|grader|aide|builder|designer|observer|auditor|guest|learner|student|fellow|mentor|helper/i;
  const INSTR_RE = { test: role => INSTR_WORD_RE.test(String(role || "")) && !NOT_PROF_RE.test(String(role || "")) };   // the same rule as INSTR_SQL
  const takesQuizzes = role => !INSTR_RE.test(String(role||"")) && !!String(role||"").trim();
  // Emails are stored lowercase (devices.student is indexed and joined to roster.email).
  const lowMail = s => (s && String(s).includes("@")) ? String(s).toLowerCase() : s;
  // SQLite lower(): ASCII letters only (JS toLowerCase also folds non-ASCII letters).
  const sqlLower = v => v == null ? null : String(v).replace(/[A-Z]+/g, m => m.toLowerCase());
  // roster_snap (migrate_029): a course's class list as the last Sync wrote it, 1 row per course.
  // Per request: ou -> [{ou,user_id,name,email,username,role}] in roster key order, or no entry (none
  // saved: callers read the roster table as before).
  const snapCache = new Map();
  async function rosterSnaps(ous) {
    const todo = [...new Set(ous.map(String))].filter(o => !snapCache.has(o));
    if (todo.length) {
      const got = new Map((await db.prepare("SELECT ou, rows FROM roster_snap WHERE ou IN (SELECT value FROM json_each(?))").bind(JSON.stringify(todo)).all()).results.map(r => [String(r.ou), r.rows]));
      for (const o of todo) { let v = null; try { const a = got.has(o) ? JSON.parse(got.get(o)) : null; if (Array.isArray(a)) v = a.map(x => ({ ou: o, user_id: x[0], name: x[1], email: x[2], username: x[3], role: x[4] })); } catch {} snapCache.set(o, v); }
    }
    const out = new Map(); for (const o of ous.map(String)) if (snapCache.get(o)) out.set(o, snapCache.get(o)); return out;
  }
  // submissions.ats (migrate_048): every completion time Brightspace reported for a student's attempts at a quiz (a JSON
  // list of ISO times, oldest first, at most 20), beside `at` (the latest). The live view matches each unlock with the
  // attempt it ended, so a student who takes an exam twice is never shown as having left the first attempt early.
  const atsWith = (ats, ...more) => { let a = []; try { a = JSON.parse(ats || "[]"); } catch {}
    const ms = [...(Array.isArray(a) ? a : []), ...more.flat()].map(x => Date.parse(String(x || ""))).filter(x => !isNaN(x));
    return JSON.stringify([...new Set(ms)].sort((x, y) => x - y).slice(-20).map(x => new Date(x).toISOString())); };
  const vt = v => String(v||"0").split(".").map(n => parseInt(n,10)||0);
  const newerOrSame = (a, b) => { const x = vt(a), y = vt(b); for (let i = 0; i < 3; i++) if ((x[i]||0) !== (y[i]||0)) return (x[i]||0) > (y[i]||0); return true; };
  // The helper was silent longer than the live window and is back: record the gap (writes nothing
  // in the normal case). Must run BEFORE the lock row is refreshed.
  const gapStmt = (db, device_id, qid) => db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) SELECT device_id,(SELECT student FROM devices WHERE device_id=?),quiz_id,'lock_gap','{\"from\":\"'||last_lock||'\"}',? FROM locks WHERE device_id=? AND quiz_id=? AND last_lock<?")
    .bind(device_id, now(), device_id, qid, new Date(Date.now() - STALE_MS).toISOString());
  // C9: may the helper unlock now on the server's word? "quiz_submitted" = the professor's Sync tab
  // saw this student complete the quiz after this lock began; "quiz_ended" = the quiz is GATED right
  // now (so LOCKqz knows every accommodation: the gate's kept special-access list), the student is not
  // in that list, this lock began before the end, and the end passed (+15 min, the helper's cap grace).
  // Never for a non-gated quiz: the server cannot see Brightspace special access there (makeup exams,
  // extended end dates), and bs_quizzes.end_date may be stale. A stopped gate (gated=0) never ends one.
  async function serverUnlock(dev, device_id, qid, anyEnd = false, out = null, sawAttempt = false) {
    const [ou, qi] = qid.split("-");
    const em = dev && dev.student && (!codesOn || Number(dev.student_verified) === 1) ? String(dev.student).toLowerCase() : null;
    const r = await db.prepare("SELECT b.end_date AS end_date, b.over_min AS over_min, q.gated AS gated, q.sa_keep AS sa_keep, (SELECT locked_at FROM locks WHERE device_id=? AND quiz_id=?) AS locked_at, r.user_id AS uid, (SELECT s.at FROM submissions s WHERE s.ou=? AND s.qi=? AND s.user_id=r.user_id) AS sub_at FROM (SELECT 1) one LEFT JOIN bs_quizzes b ON b.ou=? AND b.qi=? LEFT JOIN quizzes q ON q.ou=? AND q.qi=? LEFT JOIN roster r ON r.ou=? AND r.email=?")
      .bind(device_id, qid, ou, qi, ou, qi, ou, qi, ou, em).first();
    if (!r) return null;
    if (out) out.began = r.locked_at || null;   // when this lock began (the unlock's event keeps it: /live)
    if (r.sub_at && r.locked_at && Date.parse(r.sub_at) >= Date.parse(r.locked_at)) return "quiz_submitted";
    const end = r.end_date ? Date.parse(r.end_date) : NaN, began = r.locked_at ? Date.parse(r.locked_at) : NaN;
    // An attempt begun before the end may run on (time limit x accommodation): only after the latest end.
    if (Number(r.gated) === 1 && !isNaN(end) && !isNaN(began) && began <= end && Date.now() > latestEndMs(r.end_date, r.over_min) + 15 * 60000) {
      let kept = true;   // unreadable list = assume accommodated (never release on doubt)
      try { kept = !r.uid || JSON.parse(r.sa_keep || "[]").map(String).includes(String(r.uid)); } catch {}
      if (!kept) return "quiz_ended";
    }
    // anyEnd (checking a local unlock, not releasing one): the quiz's scheduled end has passed. Not when this computer
    // itself saw the exam's attempt page (sawAttempt) in a lock that began after that end: the exam is open to it some
    // other way (a make-up through special access, a staff Preview), and its scheduled end says nothing about that attempt.
    if (anyEnd && !isNaN(end) && Date.now() > end && !(sawAttempt && !isNaN(began) && began > end)) return "quiz_ended";
    return null;
  }
  // Per course: owned = an admin, or a verified professor who is INSTRUCTOR (same email + Brightspace
  // id) on that course's roster, has synced it; trusted = any admin/verified account has synced it.
  async function ownerInfo(ous) {
    const out = {};
    for (const part of chunk([...new Set(ous.map(String))].filter(o => /^\d+$/.test(o)), 99)) {
      const rows = (await db.prepare(`SELECT tc.ou AS ou,
          MAX(CASE WHEN tc.teacher_id='admin' OR te.role='admin' THEN 1 WHEN te.verified=1 AND EXISTS (SELECT 1 FROM roster r WHERE r.ou=tc.ou AND lower(r.email)=lower(te.email) AND r.user_id=te.bs_user_id AND ${INSTR_SQL}) THEN 1 ELSE 0 END) AS owned,
          MAX(CASE WHEN tc.teacher_id='admin' OR te.role='admin' OR te.verified=1 THEN 1 ELSE 0 END) AS trusted
        FROM teacher_courses tc LEFT JOIN teachers te ON te.id=tc.teacher_id WHERE tc.ou IN (${placeholders(part.length)}) GROUP BY tc.ou`).bind(...part).all()).results;
      for (const r of rows) out[String(r.ou)] = { owned: Number(r.owned) === 1, trusted: Number(r.trusted) === 1 };
    }
    return out;
  }
  // Retention (H15, privacy.html: 120 days): bounded clean-up of old rows (<= ~1,000 rows, cheap index
  // reads). Runs in every /sync and, so retention holds without any Sync, inside 1 in PURGE_EVERY
  // (default 200) device /report batches -- no extra D1 query (same batch).
  const purgeStmts = () => {
    const ago = d => new Date(Date.now() - d * 86400000).toISOString();
    // The short-lived rows go first. Then the oldest 300 rows, only when the very oldest left is past
    // retention (events are written in time order): 2 rows read when there is nothing to delete, instead
    // of 900 on every Sync.
    return [db.prepare("DELETE FROM events WHERE id IN (SELECT id FROM events WHERE event IN ('login_fail','pay_code_new','pay_start','pay_stripe','pay_bank','signup','stripe_sess','code_sent','code_send_failed') AND " + RL_EV + " AND ts<? LIMIT 300)").bind(ago(2)),
      db.prepare("DELETE FROM mailin WHERE id IN (SELECT id FROM mailin WHERE at<? LIMIT 300)").bind(ago(14)),
      db.prepare("DELETE FROM events WHERE id IN (SELECT id FROM events WHERE event='reset_request' AND " + RL_EV + " AND ts<? LIMIT 100)").bind(ago(30)),
      db.prepare("DELETE FROM events WHERE id IN (SELECT id FROM events ORDER BY id LIMIT (CASE WHEN (SELECT ts FROM events ORDER BY id LIMIT 1) < ? THEN 300 ELSE 0 END)) AND ts<?").bind(ago(EVENT_DAYS), ago(EVENT_DAYS)),
      db.prepare("DELETE FROM email_codes WHERE expires<?").bind(Date.now() - 86400000),
      db.prepare("DELETE FROM rl WHERE at<?").bind(ago(2)),
      db.prepare("DELETE FROM mail_sent WHERE ou='_all' AND day<?").bind(new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 13))];
  };
  // REQUIRE_GATE=1: every LOCKqz-protected quiz is gated (the Sync tab hides it and admits only students
  // LOCKqz is locking, and starts the gate by itself), and no password is given for a protected quiz
  // that is not gated while it can still be taken -- so a password passed around opens nothing.
  const gateRequired = () => String(env.REQUIRE_GATE || "") === "1";
  // Per-class scope: a class is covered by LOCKqz only when its own professor signed up and is allowed to
  // run it -- an active, synced course (admin, a trial/exempt professor, or one paid for this term) that the
  // professor has not turned off. A class with no such professor is not LOCKqz's to touch (no lock, no
  // charge, no report). "active" mirrors me.active + releaseUnpaid: admin, trial(exempt), active_until, or
  // a paid section. One indexed read.
  // A quiz LOCKqz does not protect: its class does not use LOCKqz (courseCovered), or its exam is shown as
  // "Not protected" (synced from Brightspace, no LOCKqz password, none being taken out). A quiz newer than
  // the last Sync is not known yet: it counts as protected (the Sync protects it by default).
  // LOCKqz's password still in Brightspace (the exam or its whole class switched off, or its professor's access ended,
  // and no Sync has taken the password out yet: pending_clear): only a computer LOCKqz locks can open the exam, so it
  // stays LOCKqz's until then -- never an exam nobody can open.
  const examNotOurs = async (ou, qi) => {
    const qp = await db.prepare("SELECT (SELECT 1 FROM quizzes WHERE ou=? AND qi=?) AS qrow, (SELECT 1 FROM bs_quizzes WHERE ou=? AND qi=?) AS bq, (SELECT 1 FROM pending_clear WHERE ou=? AND qi=?) AS pc").bind(ou, qi, ou, qi, ou, qi).first();
    if (qp && qp.pc) return false;
    if (!(await courseCovered(ou))) return true;
    return !!(qp && !qp.qrow && qp.bq);
  };
  const courseCovered = async ou => {
    const o = String(ou), d = laToday(), ex = [...exemptSet(env)];
    const exSql = (profFree(env) ? " OR 1=1" : "") + (ex.length ? ` OR lower(t.email) IN (${placeholders(ex.length)})` : "");
    // Covered when the class is ON (not turned off) AND either it has a protected quiz already (only an
    // active professor's quizzes survive -- releaseUnpaid strips an unpaid one's), OR an active, signed-up
    // professor has it synced (covers a brand-new quiz before protect-by-default has run).
    const r = await db.prepare(
      `SELECT 1 FROM (SELECT 1) WHERE NOT EXISTS (SELECT 1 FROM course_off WHERE ou=?)
         AND (EXISTS (SELECT 1 FROM quizzes WHERE ou=?)
              OR EXISTS (SELECT 1 FROM teacher_courses tc LEFT JOIN teachers t ON t.id=tc.teacher_id
                   WHERE tc.ou=? AND COALESCE(tc.in_sync,1)<>0
                     AND (tc.teacher_id='admin' OR t.role='admin'
                          OR ((t.verified=1 OR t.vouched=1) AND (COALESCE(t.active_until,'')>=? OR EXISTS (SELECT 1 FROM paid_sections ps WHERE ps.teacher_id=t.id AND ps.until>=?)${exSql})))))`)
      .bind(o, o, o, d, d, ...ex).first();
    return !!r;
  };
  // Automatic email to students (owner, 22 Nov 2026): none unless LOCKqz is on for their class, and none for the
  // classes of a professor on MAIL_HOLD until that professor emails the class himself (Email students).
  // openSql(col) = the SQL test that class `col` may get automatic student email, with its arguments:
  //  * STUDENT_MAIL_ON = "1": the class is not turned off and LOCKqz covers it (courseCovered's rule);
  //  * MAIL_HOLD (professors' emails): a class whose class list names one of them, or that one of them synced,
  //    waits until a professor (never the admin) has pressed Email students for it (mail_sent ou / 'prof' / 'first').
  // null when neither is set: every class may, as before.
  const mailHold = () => [...new Set(String(env.MAIL_HOLD || "").split(",").map(x => x.trim().toLowerCase()).filter(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)))];
  const openSql = col => {
    const on = String(env.STUDENT_MAIL_ON || "") === "1", hold = mailHold();
    if (!on && !hold.length) return null;
    const parts = [], args = [];
    if (on) {
      const d = laToday(), ex = [...exemptSet(env)];
      parts.push(`NOT EXISTS (SELECT 1 FROM course_off mo WHERE mo.ou=${col})
        AND (EXISTS (SELECT 1 FROM quizzes mq WHERE mq.ou=${col})
             OR EXISTS (SELECT 1 FROM teacher_courses mc LEFT JOIN teachers mt ON mt.id=mc.teacher_id
                  WHERE mc.ou=${col} AND COALESCE(mc.in_sync,1)<>0
                    AND (mc.teacher_id='admin' OR mt.role='admin'
                         OR ((mt.verified=1 OR mt.vouched=1) AND (COALESCE(mt.active_until,'')>=? OR EXISTS (SELECT 1 FROM paid_sections mp WHERE mp.teacher_id=mt.id AND mp.until>=?)${profFree(env) ? " OR 1=1" : ""}${ex.length ? ` OR lower(mt.email) IN (${placeholders(ex.length)})` : ""})))))`);
      args.push(d, d, ...ex);
    }
    if (hold.length) { const h = heldSql(col); parts.push(`NOT ${h.sql}`); args.push(...h.args); }
    return { sql: "(" + parts.join(" AND ") + ")", args };
  };
  // A class held for a MAIL_HOLD professor: its class list names one of them, or one of them synced it, and no
  // professor has pressed Email students for it yet (mail_sent ou / 'prof' / 'first'). null when MAIL_HOLD is empty.
  // openSql keeps such a class from automatic student email; /bs tells the dashboard (its reminders wait).
  const heldSql = col => { const hold = mailHold(); if (!hold.length) return null; const ph = placeholders(hold.length);
    return { sql: `((EXISTS (SELECT 1 FROM roster mh WHERE mh.email IN (${ph}) AND mh.ou=${col})
              OR EXISTS (SELECT 1 FROM teacher_courses mhc JOIN teachers mht ON mht.id=mhc.teacher_id WHERE mhc.ou=${col} AND lower(mht.email) IN (${ph})))
            AND NOT EXISTS (SELECT 1 FROM mail_sent mm WHERE mm.ou=${col} AND mm.kind='prof' AND mm.day='first'))`, args: [...hold, ...hold] }; };
  // The classes among `list` held that way (none when MAIL_HOLD is empty).
  async function heldOus(list) {
    const ous = [...new Set(list.map(String))].filter(o => /^\d+$/.test(o)), h = heldSql("o.value"), out = new Set();
    if (!h || !ous.length) return out;
    for (const part of chunk(ous, 90))
      (await db.prepare(`SELECT o.value AS ou FROM json_each(?) o WHERE ${h.sql}`).bind(JSON.stringify(part), ...h.args).all()).results.forEach(r => out.add(String(r.ou)));
    return out;
  }
  // The classes among `list` that may get automatic student email (all of them when openSql is null).
  async function openOus(list) {
    const ous = [...new Set(list.map(String))].filter(o => /^\d+$/.test(o)), op = openSql("o.value");
    if (!op) return new Set(ous);
    const out = new Set();
    for (const part of chunk(ous, 90))
      (await db.prepare(`SELECT o.value AS ou FROM json_each(?) o WHERE ${op.sql}`).bind(JSON.stringify(part), ...op.args).all()).results.forEach(r => out.add(String(r.ou)));
    return out;
  }
  // A student may get automatic email when the class list of such a class names them (emailCol: SQL giving their
  // lowercase email). Nothing to add when openSql is null.
  const studentOpen = emailCol => { const op = openSql("ms.ou");
    return op ? { sql: ` AND EXISTS (SELECT 1 FROM roster ms WHERE ms.email=${emailCol} AND ${op.sql})`, args: op.args } : { sql: "", args: [] }; };
  // ---- the one Gmail budget (see MAIL_HARD_MAX above) ----
  const hourKey = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 13);
  const mailUsed = async () => Number((await db.prepare("SELECT COALESCE(SUM(n),0) AS n FROM mail_sent WHERE ou='_all' AND kind='total' AND day>=?").bind(hourKey(Date.now() - 24 * 3600000)).first())?.n || 0);
  const mailRoom = async (n, cls) => (await mailUsed()) + n <= (cls === "auto" ? MAIL_AUTO_MAX : MAIL_HARD_MAX);
  const mailCount = n => db.prepare("INSERT INTO mail_sent (ou,kind,day,n,at) VALUES ('_all','total',?,?,?) ON CONFLICT(ou,kind,day) DO UPDATE SET n=n+excluded.n, at=excluded.at").bind(hourKey(), n, now()).run();
  // cls: "essential" (codes, receipts, pay links, payment notices, gate waits) or "auto" (everything else).
  // SES (when on) has its own 24 h budget (SES_DAILY_MAX; automatic mail up to 80% of it); Gmail is the fallback.
  const sesUsed = async () => Number((await db.prepare("SELECT COALESCE(SUM(n),0) AS n FROM mail_sent WHERE ou='_all' AND kind='ses' AND day>=?").bind(hourKey(Date.now() - 24 * 3600000)).first())?.n || 0);
  const sesRoom = async (n, cls) => (await sesUsed()) + n <= (cls === "auto" ? Math.floor(sesMax(env) * 0.8) : sesMax(env));
  const sesCount = n => db.prepare("INSERT INTO mail_sent (ou,kind,day,n,at) VALUES ('_all','ses',?,?,?) ON CONFLICT(ou,kind,day) DO UPDATE SET n=n+excluded.n, at=excluded.at").bind(hourKey(), n, now()).run();
  const sesFail = e => db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind("mail", null, null, "ses_failed", String(e && e.message || e).slice(0, 200), now()).run().catch(() => {});
  const resendUsed = async () => Number((await db.prepare("SELECT COALESCE(SUM(n),0) AS n FROM mail_sent WHERE ou='_all' AND kind='resend' AND day>=?").bind(hourKey(Date.now() - 24 * 3600000)).first())?.n || 0);
  const resendRoom = async (n, cls) => (await resendUsed()) + n <= (cls === "auto" ? Math.floor(resendMax(env) * 0.8) : resendMax(env));
  const resendCount = n => db.prepare("INSERT INTO mail_sent (ou,kind,day,n,at) VALUES ('_all','resend',?,?,?) ON CONFLICT(ou,kind,day) DO UPDATE SET n=n+excluded.n, at=excluded.at").bind(hourKey(), n, now()).run();
  const resendFail = e => db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind("mail", null, null, "resend_failed", String(e && e.message || e).slice(0, 200), now()).run().catch(() => {});
  const s2gUsedDay = async () => Number((await db.prepare("SELECT COALESCE(SUM(n),0) AS n FROM mail_sent WHERE ou='_all' AND kind='smtp2go' AND day>=?").bind(hourKey(Date.now() - 24 * 3600000)).first())?.n || 0);
  const s2gUsedMonth = async () => Number((await db.prepare("SELECT n FROM mail_sent WHERE ou='_month' AND kind='smtp2go' AND day=?").bind(s2gCycle(env)).first())?.n || 0);
  const s2gRoom = async (n, cls) => (await s2gUsedDay()) + n <= (cls === "auto" ? Math.floor(s2gDayMax(env) * 0.8) : s2gDayMax(env)) && (await s2gUsedMonth()) + n <= s2gMonthMax(env);
  const s2gCount = n => db.batch([
    db.prepare("INSERT INTO mail_sent (ou,kind,day,n,at) VALUES ('_all','smtp2go',?,?,?) ON CONFLICT(ou,kind,day) DO UPDATE SET n=n+excluded.n, at=excluded.at").bind(hourKey(), n, now()),
    db.prepare("INSERT INTO mail_sent (ou,kind,day,n,at) VALUES ('_month','smtp2go',?,?,?) ON CONFLICT(ou,kind,day) DO UPDATE SET n=n+excluded.n, at=excluded.at").bind(s2gCycle(env), n, now())]);
  const s2gFail = e => db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind("mail", null, null, "smtp2go_failed", String(e && e.message || e).slice(0, 200), now()).run().catch(() => {});
  const mjUsedDay = async () => Number((await db.prepare("SELECT COALESCE(SUM(n),0) AS n FROM mail_sent WHERE ou='_all' AND kind='mailjet' AND day>=?").bind(hourKey(Date.now() - 24 * 3600000)).first())?.n || 0);
  const mjUsedMonth = async () => Number((await db.prepare("SELECT n FROM mail_sent WHERE ou='_month' AND kind='mailjet' AND day=?").bind(mjMonth()).first())?.n || 0);
  const mjRoom = async (n, cls) => (await mjUsedDay()) + n <= (cls === "auto" ? Math.floor(mjDayMax(env) * 0.8) : mjDayMax(env)) && (await mjUsedMonth()) + n <= mjMonthMax(env);
  const mjCount = n => db.batch([
    db.prepare("INSERT INTO mail_sent (ou,kind,day,n,at) VALUES ('_all','mailjet',?,?,?) ON CONFLICT(ou,kind,day) DO UPDATE SET n=n+excluded.n, at=excluded.at").bind(hourKey(), n, now()),
    db.prepare("INSERT INTO mail_sent (ou,kind,day,n,at) VALUES ('_month','mailjet',?,?,?) ON CONFLICT(ou,kind,day) DO UPDATE SET n=n+excluded.n, at=excluded.at").bind(mjMonth(), n, now())]);
  const mjFail = e => db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind("mail", null, null, "mailjet_failed", String(e && e.message || e).slice(0, 200), now()).run().catch(() => {});
  // -> "ses" | "resend" | "smtp2go" | "mailjet" | "gmail"; throws { budget: true } when no channel has room, or the last channel's error.
  let mailOkMarked = false;
  async function sendVia(to, subject, text, opts, cls) {
    subject = String(subject == null ? "" : subject).replace(/\s+/g, " ").trim().slice(0, 250);   // a subject is one line, whatever an exam or class is called
    if (!opts || !opts.html) opts = { ...(opts || {}), html: autoHtml(text, { sign: !(opts && opts.inbox) }) };   // every email branded
    // Mail sent From lockqz.com (Resend) keeps its lockqz.com links and logo: same domain as the sender.
    // Every other channel sends from another domain, so its links go through lockqz.pages.dev (mailLinks).
    const own = { text, opts };
    text = mailLinks(env, text); opts = { ...opts, html: mailLinks(env, opts.html) };
    const k = Array.isArray(to) ? to.length : 1;
    if (sesOn(env) && await sesRoom(k, cls)) {
      try { await sesSend(env, to, subject, text, opts); try { await sesCount(k); } catch {} return "ses"; }
      catch (e) { await sesFail(e); }
    }
    // From lockqz.com: Resend first, then SMTP2GO. Gmail only when GMAIL_BACKUP allows it.
    const viaOwn = ownOn(env) && resendTo(env, to), backup = !viaOwn || gmailBackup(env);
    let ownErr = null;
    if (viaOwn && resendOn(env) && await resendRoom(resendCost(to), cls)) {
      try { await resendSend(env, to, subject, own.text, own.opts); try { await resendCount(resendCost(to)); } catch {}
        if (!mailOkMarked) { mailOkMarked = true; await clockMark("mail_ok"); }
        return "resend"; }
      catch (e) { ownErr = e; await resendFail(e); }
    }
    if (viaOwn && smtp2goOn(env) && await s2gRoom(s2gCost(to), cls)) {
      try { await smtp2goSend(env, to, subject, own.text, own.opts); try { await s2gCount(s2gCost(to)); } catch {}
        if (!mailOkMarked) { mailOkMarked = true; await clockMark("mail_ok"); }
        return "smtp2go"; }
      catch (e) { ownErr = e; await s2gFail(e); }
    }
    if (viaOwn && mailjetOn(env) && await mjRoom(mjCost(to), cls)) {
      try { await mailjetSend(env, to, subject, own.text, own.opts); try { await mjCount(mjCost(to)); } catch {}
        if (!mailOkMarked) { mailOkMarked = true; await clockMark("mail_ok"); }
        return "mailjet"; }
      catch (e) { ownErr = e; await mjFail(e); }
    }
    if (ownErr && !backup) { await clockMark("mail_fail"); throw ownErr; }
    if (!backup || !gmailOn(env) || !(await mailRoom(k, cls))) { const e = new Error("mail_budget"); e.budget = true; throw e; }
    // A failed Gmail send is kept (time + reason in the activity log) and a good one clears it, so the admin
    // sees at once when sign-in codes and reminders stop going out (e.g. the Gmail connection was revoked).
    try { await sendMail(env, to, subject, text, opts); }
    catch (e) { await clockMark("mail_fail");
      try { await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind("mail", null, null, "mail_fail", String(e && e.message || e).slice(0, 300), now()).run(); } catch {}
      throw e; }
    if (!mailOkMarked) { mailOkMarked = true; await clockMark("mail_ok"); }   // once per request: every send after the first costs one database call less
    try { await mailCount(k); } catch {}
    return "gmail";
  }
  async function mailOut(to, subject, text, opts = {}, cls = "essential") { return sendVia(to, subject, text, opts, cls); }
  const nudgeGate = async (ou, qi) => {
    try {
      if (!codesOn) return false;
      // Once per disconnection episode (Anthony 27 Oct): email only when the gate is not running, and only
      // once -- the "gate:<qi>" row stays until the gate next starts (/gate on deletes it), so the next
      // time the professor is not connected for this quiz LOCKqz emails once more, never hourly.
      const key = "gate:" + qi;
      const t = await db.prepare("SELECT t.email AS email, tc.name AS course FROM teacher_courses tc JOIN teachers t ON t.id=tc.teacher_id WHERE tc.ou=? AND (t.verified=1 OR t.role='admin') AND NOT EXISTS (SELECT 1 FROM sync_nudges n WHERE n.ou=? AND n.qi=?) ORDER BY t.role='admin' LIMIT 1")
        .bind(ou, ou, key).first();
      if (!t || !t.email) return false;
      const ins = await db.prepare("INSERT OR IGNORE INTO sync_nudges (ou,qi,at) VALUES (?,?,?)").bind(ou, key, now()).run();
      if (!ins.meta.changes) return false;
      const course = String(t.course || "your class").replace(/^\d+_\d+\s*/, "").slice(0, 120);
      const text = `A student is waiting to start a LOCKqz quiz in ${course}, and LOCKqz can't open it yet because your Chrome isn't connected.\n\nOpen Chrome on a computer that's on, sign in to Brightspace, and keep it open until the quiz ends. The student gets in by themselves within a minute.\n\nLOCKqz`;
      const go = mailOut(t.email, "LOCKqz: a student is waiting — open Chrome", text, {}, "essential").catch(() => {});
      if (typeof context.waitUntil === "function") context.waitUntil(go); else await go;
      return true;
    } catch { return false; }
  };
  const purgeDue = () => Math.random() * Math.max(1, Number(env.PURGE_EVERY || 200)) < 1;
  // A student opened a quiz LOCKqz has never seen (made after the professor's last Sync, so it carries no
  // LOCKqz password): email that course's professor once per quiz, at most once per 6 h per course.
  // Costs one read, and one row written only when an email goes out.
  const nudgeUnsynced = async (ou, qi) => {
    try {
      if (!codesOn) return false;
      const since = new Date(Date.now() - 6 * 3600000).toISOString();
      const t = await db.prepare("SELECT t.email AS email, tc.name AS course FROM teacher_courses tc JOIN teachers t ON t.id=tc.teacher_id WHERE tc.ou=? AND (t.verified=1 OR t.role='admin') AND NOT EXISTS (SELECT 1 FROM sync_nudges n WHERE n.ou=? AND (n.qi=? OR n.at>?)) ORDER BY t.role='admin' LIMIT 1")
        .bind(ou, ou, qi, since).first();
      if (!t || !t.email) return false;
      const ins = await db.prepare("INSERT OR IGNORE INTO sync_nudges (ou,qi,at) VALUES (?,?,?)").bind(ou, qi, now()).run();
      if (!ins.meta.changes) return false;
      const course = String(t.course || "your class").replace(/^\d+_\d+\s*/, "").slice(0, 120);
      const text = `A student just opened a quiz in ${course} that LOCKqz has not seen yet, so it has no LOCKqz password.\n\nOpen Brightspace in Chrome (with LOCKqz) once. LOCKqz picks up the new quiz by itself.\n\nLOCKqz`;
      const go = mailOut(t.email, "LOCKqz: open Brightspace in Chrome for your new quiz", text, {}, "auto").catch(() => {});
      if (typeof context.waitUntil === "function") context.waitUntil(go); else await go;
      return true;
    } catch { return false; }
  };
  // ---- Brightspace's own "turned in" email (22 Nov 2026) ----
  // Each protected quiz's Notification Email (Brightspace quiz settings, Attempts & Completion) carries LOCKqz's
  // address for that quiz beside the professor's own, set by the professor's Sync (sync.js): quiz+<ou>-<qi>-<tok>@
  // lockqz.com, tok = an HMAC of the quiz, so nobody can make up an address for a quiz. Brightspace emails it the
  // moment an attempt is submitted; LOCKqz's Email Worker (app/mailin) hands each email to POST /mailin. mailinRun
  // finds the student on the class list, records the submission (the same row the Sync writes, so a computer that
  // holds AI off gets it back at once), and tells the professor once when none of that student's computers locked
  // for the quiz. MAILIN_ON = "1" turns it on (the Sync then sets the address).
  const mailinOn = () => String(env.MAILIN_ON || "") === "1";
  const mailTok = async (ou, qi) => (await hmacHex(String(env.ROT_SECRET || env.TEACHER_KEY || "lqz-fallback"), "lqz-quiz-mail:" + ou + "-" + qi)).slice(0, 12);
  const quizMail = async (ou, qi) => `${String(env.MAILIN_USER || "quiz")}+${ou}-${qi}-${await mailTok(ou, qi)}@${String(env.MAILIN_DOMAIN || "lockqz.com")}`;
  // The one student an email is about: their email, user name, org id or Brightspace id in it beats their name; two
  // students alike (the same name and nothing else) = nobody, never a wrong student. Instructors are never it.
  function mailStudent(text, ros) {
    const low = String(text || "").toLowerCase(), words = " " + nameToks(text).join(" ") + " ";
    const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const has = x => !!x && x.length >= 3 && new RegExp("(^|[^a-z0-9._@-])" + esc(x) + "($|[^a-z0-9._@-])").test(low);
    let best = 0, who = [];
    for (const r of ros) {
      if (INSTR_RE.test(String(r.role || ""))) continue;
      const em = String(r.email || "").toLowerCase(), un = String(r.username || "").toLowerCase(), oid = String(r.org_id || "").toLowerCase(), uid = String(r.user_id || "");
      let sc = 0;
      if (em.includes("@") && has(em)) sc = 4;
      else if (has(un) || (oid.length >= 4 && has(oid)) || (/^\d{3,}$/.test(uid) && new RegExp("(uid|userid|user_?id|ui)(=|%3d|:)\\s*" + uid + "(?!\\d)").test(low))) sc = 3;
      else {
        const t = nameToks(r.name);
        if (t.length >= 2 && [t.join(" "), t[0] + " " + t[t.length - 1], t[t.length - 1] + " " + t[0]].some(n => words.includes(" " + n + " "))) sc = 2;
      }
      if (sc > best) { best = sc; who = [r]; } else if (sc && sc === best) who.push(r);
    }
    return who.length === 1 ? who[0] : null;
  }
  // A submission Brightspace reported for a student none of whose computers locked for that quiz, whom the professor
  // did not let in without LOCKqz: the class's professors are told once per student and quiz (the live view shows it
  // red too: /live's no_lqz rows come from the same submission row).
  async function mailinNoLqz(ou, qi, s, at) {
    const em = String(s.email || "").toLowerCase(), qid = ou + "-" + qi;
    if (!em.includes("@") || await examNotOurs(ou, qi)) return false;
    if (await db.prepare("SELECT 1 AS x FROM events e WHERE e.quiz_id=? AND e.event IN ('lock','password_released') AND (lower(e.student)=? OR e.device_id IN (SELECT device_id FROM devices WHERE lower(student)=?)) LIMIT 1").bind(qid, em, em).first()) return false;
    if (await db.prepare("SELECT 1 AS x FROM letin WHERE ou=? AND qi=? AND lower(email)=?").bind(ou, qi, em).first()) return false;
    const ins = await db.prepare("INSERT OR IGNORE INTO sync_nudges (ou,qi,at) VALUES (?,?,?)").bind("nolqz:" + ou, qi + ":" + String(s.user_id), now()).run();
    if (!ins.meta.changes) return false;
    await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (NULL,?,?,'no_lqz_submit',?,?)").bind(em, qid, JSON.stringify({ via: "brightspace_email", at }), now()).run().catch(() => {});
    if (!codesOn) return true;
    const ts = (await db.prepare("SELECT DISTINCT t.email AS email, t.role AS role FROM teacher_courses tc JOIN teachers t ON t.id=tc.teacher_id WHERE tc.ou=? AND (t.verified=1 OR t.role='admin') AND t.email IS NOT NULL").bind(ou).all()).results || [];
    const to = ts.filter(t => t.role !== "admin").length ? ts.filter(t => t.role !== "admin") : ts.slice(0, 1);
    const q = await db.prepare("SELECT (SELECT name FROM bs_quizzes WHERE ou=? AND qi=?) AS quiz, (SELECT name FROM teacher_courses WHERE ou=? LIMIT 1) AS course").bind(ou, qi, ou).first();
    const qn = String(q?.quiz || "a quiz").slice(0, 120), cn = String(q?.course || "your class").replace(/^\d+_\d+\s*/, "").slice(0, 120), who = String(s.name || em).slice(0, 80);
    const text = `Brightspace reports that ${who} submitted ${qn} in ${cn}${mailWhen(at) ? " at " + mailWhen(at) : ""}, and none of their computers was locked by LOCKqz for it, so AI was not blocked during that attempt.\n\nIt is marked red on your LOCKqz page.\n\nLOCKqz`;
    for (const t of to) {
      const go = mailOut(t.email, `LOCKqz: ${who} took ${qn} without LOCKqz`, text, {}, "auto").catch(() => {});
      if (typeof context.waitUntil === "function") context.waitUntil(go); else await go;
    }
    return true;
  }
  // Reads the emails not read yet (one by its id, one quiz's, or the oldest 20). The text is kept only when no student
  // was found in it (so Brightspace's wording can be learned), at most 14 days (purgeStmts).
  async function mailinRun(f = {}) {
    if (!mailinOn()) return 0;
    const q = f.id ? db.prepare("SELECT * FROM mailin WHERE id=? AND state='new'").bind(Number(f.id))
      : f.ou ? db.prepare("SELECT * FROM mailin WHERE state='new' AND ou=? AND qi=? ORDER BY id LIMIT 20").bind(String(f.ou), String(f.qi))
      : db.prepare("SELECT * FROM mailin WHERE state='new' ORDER BY id LIMIT 20");
    let n = 0;
    for (const m of ((await q.all()).results || [])) {
      const ou = String(m.ou || ""), qi = String(m.qi || "");
      let state = "unmatched", uid = null;
      const ros = (await db.prepare("SELECT user_id,name,email,username,org_id,role FROM roster WHERE ou=?").bind(ou).all()).results || [];
      const st = mailStudent(`${m.subject || ""}\n${m.body || ""}`, ros);
      if (st) {
        state = "done"; uid = String(st.user_id); n++;
        const at = m.at || now(), had = await db.prepare("SELECT at, ats FROM submissions WHERE ou=? AND qi=? AND user_id=?").bind(ou, qi, uid).first();
        await db.prepare("INSERT INTO submissions (ou,qi,user_id,at,ats) VALUES (?,?,?,?,?) ON CONFLICT(ou,qi,user_id) DO UPDATE SET at=CASE WHEN submissions.at IS NULL OR submissions.at < excluded.at THEN excluded.at ELSE submissions.at END, ats=excluded.ats")
          .bind(ou, qi, uid, at, atsWith(had && had.ats, had && had.at, at)).run();
        try { await mailinNoLqz(ou, qi, st, at); } catch {}
      }
      await db.prepare("UPDATE mailin SET state=?, user_id=?, body=CASE WHEN ?='done' THEN NULL ELSE body END WHERE id=?").bind(state, uid, state, m.id).run();
    }
    return n;
  }
  // ---- per-section billing ($1,000 per section per semester) ----
  // A Brightspace course (ou) is paid when the professor paid for the USC section(s) it holds.
  // Admin and an account-wide activation (active_until) count as paid for everything.
  const PRICE = 5000;   // flat, per professor per semester (all their sections); paid = admin Activate until the semester end
  const secNums = txt => (String(txt).match(/(?<!\d)\d{5}(?!\d)/g) || []);
  const courseKeys = txt => { const out = new Set(); const re = /(?<![A-Z])([A-Z]{2,5})[\s_\-]*(\d{3}[A-Z]?)(?![0-9])/g; let m; while ((m = re.exec(String(txt).toUpperCase()))) out.add(m[1] + m[2]); return [...out]; };
  const ckey = c => String(c||"").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const paidCache = new Map();   // per request: teacher id -> paid_sections rows; `${id}:${ou}` -> bool
  async function paidOuFor(t, ou) { return (await paidOusFor(t, [ou])).has(String(ou)); }
  // Batched: a section-billed professor with 20 courses costs ~4 queries, not ~1 per course.
  async function paidOusFor(t, list) {
    const ous = [...new Set(list.map(String))].filter(o => /^\d+$/.test(o)), out = new Set();
    if (!t || !ous.length) return out;
    if (t.admin || t.active) { ous.forEach(o => out.add(o)); return out; }
    const todo = ous.filter(o => { const k = `${t.id}:${o}`; if (paidCache.has(k)) { if (paidCache.get(k)) out.add(o); return false; } return true; });
    if (!todo.length) return out;
    if (!paidCache.has(t.id)) paidCache.set(t.id, (await db.prepare("SELECT term,section,course,first,last FROM paid_sections WHERE teacher_id=? AND until>=?").bind(t.id, laToday()).all().catch(()=>({results:[]}))).results);
    const paid = paidCache.get(t.id);
    const done = (o, v) => { paidCache.set(`${t.id}:${o}`, v); if (v) out.add(o); };
    if (!paid.length) { todo.forEach(o => done(o, false)); return out; }
    const tcs = new Map();
    for (const part of chunk(todo, 98))
      for (const r of (await db.prepare(`SELECT ou,name,code,teacher_id FROM teacher_courses WHERE ou IN (${placeholders(part.length)})`).bind(...part).all()).results) {
        const k = String(r.ou), cur = tcs.get(k);
        if (!cur || (r.teacher_id === t.id && cur.teacher_id !== t.id)) tcs.set(k, r);   // the caller's own row first
      }
    const paidSec = new Set(paid.map(x => String(x.section)));
    const txtOf = o => { const tc = tcs.get(o); return tc ? `${tc.name||""} ${tc.code||""}` : null; };
    // Section numbers named by any shell -> which real USC course each belongs to (one query per 99).
    const allNums = [...new Set(todo.flatMap(o => txtOf(o) ? secNums(txtOf(o)) : []))];
    const realSec = new Map();
    for (const part of chunk(allNums, 99))
      for (const r of (await db.prepare(`SELECT section,course FROM usc_sections WHERE section IN (${placeholders(part.length)})`).bind(...part).all()).results)
        (realSec.get(String(r.section)) || realSec.set(String(r.section), []).get(String(r.section))).push(r);
    const teachAll = new Map();   // "term|last|first" -> sections that person teaches (one query each, usually one)
    const taught = async h => { const k = `${h.term}|${String(h.last||"").toLowerCase()}|${String(h.first||"").toLowerCase()}`;
      if (!teachAll.has(k)) teachAll.set(k, (await db.prepare("SELECT DISTINCT section,course FROM usc_sections WHERE term=? AND lower(last)=lower(?) AND lower(first)=lower(?)").bind(h.term, h.last||"", h.first||"").all()).results);
      return teachAll.get(k); };
    for (const o of todo) {
      const txt = txtOf(o);
      if (txt === null) { done(o, false); continue; }
      const nums = secNums(txt);
      if (nums.some(n => paidSec.has(n))) { done(o, true); continue; }
      let ok = false;
      for (const c of courseKeys(txt)) {
        const here = paid.filter(x => ckey(x.course) === c);
        if (!here.length) continue;
        // The shell names specific real sections of this course, none of them paid -> not paid.
        if (nums.length && nums.some(n => (realSec.get(n) || []).some(r => ckey(r.course) === c))) continue;
        // Combined shell (no section numbers): every section of this course the professor teaches must be paid.
        const all = (await taught(here[0])).filter(r => ckey(r.course) === c);
        if (!all.length || all.every(r => paidSec.has(String(r.section)))) { ok = true; break; }
      }
      done(o, ok);
    }
    return out;
  }
  const paidOu = ou => paidOuFor(me, ou);
  // Release every quiz this professor protects in a course that is not paid (next Sync removes the
  // password from Brightspace, so no student is locked out).
  async function releaseUnpaid(t) {
    if (!t || t.admin || t.active) return false;    // fully active: nothing to release (no query)
    const qs = (await db.prepare("SELECT qi,ou,password FROM quizzes WHERE teacher_id=? AND ou IS NOT NULL").bind(t.id).all()).results;
    if (!qs.length) return false;
    const paidSet = await paidOusFor(t, qs.map(q => String(q.ou)));
    // Co-taught course: another trusted instructor of it who is active (or has paid sections) keeps
    // its quizzes protected (I-M8). One query for all unpaid courses.
    const unpaidOus = [...new Set(qs.map(q => String(q.ou)).filter(o => !paidSet.has(o)))];
    const covered = new Set(), ex = [...exemptSet(env)];   // a co-teacher who never pays (FREE_FOREVER / FEE_EXEMPT) counts as active
    for (const part of chunk(unpaidOus, 90))
      (await db.prepare(`SELECT DISTINCT r.ou AS ou FROM roster r JOIN teachers te ON te.email=r.email AND te.bs_user_id=r.user_id WHERE r.ou IN (${placeholders(part.length)}) AND te.id<>? AND (te.role='admin' OR (te.verified=1 AND (te.active_until>=? OR EXISTS (SELECT 1 FROM paid_sections ps WHERE ps.teacher_id=te.id AND ps.until>=?)${profFree(env) ? " OR 1=1" : ""}${ex.length ? ` OR lower(te.email) IN (${placeholders(ex.length)})` : ""}))) AND ${INSTR_SQL} AND ${TRUSTED_TC}`)
        .bind(...part, t.id, laToday(), laToday(), ...ex).all()).results.forEach(x => covered.add(String(x.ou)));
    const st = [];
    for (const q of qs) {
      const ou = String(q.ou);
      if (paidSet.has(ou) || covered.has(ou)) continue;
      st.push(db.prepare("INSERT OR REPLACE INTO pending_clear (ou,qi,password) VALUES (?,?,?)").bind(ou, String(q.qi), q.password));
      st.push(db.prepare("DELETE FROM quizzes WHERE qi=? AND ou=? AND teacher_id=?").bind(q.qi, ou, t.id));
    }
    await runBatches(db, st);
    return st.length > 0;    // true = quizzes / pending_clear changed
  }
  // [current term, next term] by USC's calendar (TERMS below): the term in session, or between terms
  // the one that just ended (so a payment then counts for the next one).
  const curTerms = () => { const d = laToday(); let c = payTerm(d); if (d < termDates(c)[0]) c = prevTerm(c); return [c, nextTerm(c)]; };
  const splitName = n => { const w = String(n||"").trim().split(/\s+/).filter(Boolean); return w.length >= 2 ? { first: w[0], last: w[w.length-1] } : null; };
  async function payCode(tid) {
    const ex = await db.prepare("SELECT code FROM pay_codes WHERE teacher_id=?").bind(tid).first();
    if (ex) return ex.code;
    // Professor memo = "LQ" + 5 (7 chars); student = "LQS" + 5 (8 chars). Never start a professor code
    // with S, so a memo is never ambiguous to a person reading it (settle() goes by length anyway).
    let code; do { code = "LQ" + rid(5).toUpperCase(); } while (code[2] === "S");
    await db.prepare("INSERT OR IGNORE INTO pay_codes (teacher_id,code) VALUES (?,?)").bind(tid, code).run();
    return (await db.prepare("SELECT code FROM pay_codes WHERE teacher_id=?").bind(tid).first()).code;
  }
  // The professor's USC sections (public Schedule of Classes), with what is paid.
  async function sectionsFor(tid, name) {
    const nm = splitName(name);
    const [cur, nxt] = curTerms();
    if (!nm) return { name: name||null, sections: [] };
    let rows = (await db.prepare("SELECT term,section,course,title,first,last FROM usc_sections WHERE term IN (?,?) AND lower(last)=lower(?) AND lower(first)=lower(?) ORDER BY term,course,section").bind(cur, nxt, nm.last, nm.first).all()).results;
    if (!rows.length) rows = (await db.prepare("SELECT term,section,course,title,first,last FROM usc_sections WHERE term IN (?,?) AND lower(last)=lower(?) AND lower(first) LIKE lower(?) ORDER BY term,course,section").bind(cur, nxt, nm.last, nm.first.slice(0,1) + "%").all()).results;
    const paid = new Map((await db.prepare("SELECT term,section,until FROM paid_sections WHERE teacher_id=?").bind(tid).all()).results.map(r => [r.term + ":" + r.section, r.until]));
    const today = laToday();
    const seen = new Set(), sections = [];
    for (const r of rows) { const k = r.term + ":" + r.section; if (seen.has(k)) continue; seen.add(k);
      const u = paid.get(k); sections.push({ ...r, paid: !!u && u >= today, paid_until: u || null }); }
    // Show the current term if it has sections, else the next one.
    const term = sections.some(x => x.term === cur) ? cur : (sections.length ? nxt : cur);
    return { name: `${nm.first} ${nm.last}`, term, sections: sections.filter(x => x.term === term) };
  }
  // ---- payments: Venmo / Zelle, matched automatically from the payment alert emails ----
  // A Google Apps Script in the Gmail that receives the Venmo/Zelle alerts posts each payment to
  // /pay/notify. The memo code (LQSxxxxx student, LQxxxxx professor) says who paid.
  const STUDENT_FEE = Number(env.STUDENT_FEE || 180);
  // How soon an app asks again while its student is unpaid at an exam (seconds; apps 0.6.23+, for the first
  // minutes after the pay page opened): the quiz password follows the payment within this.
  const PAY_RECHECK_S = Math.max(2, Math.min(60, Number(env.PAY_RECHECK_S) || 3));
  // Student payment routes (no fees): Zelle (the business account's Zelle when ZELLE_BUSINESS_TO is set)
  // and bank transfer by invoice. Venmo only if STUDENT_VENMO=1 (off: personal Venmo bans business use).
  const stuZelle = () => String(env.ZELLE_BUSINESS_TO || env.ZELLE_TO || "") || null;
  const stuVenmo = () => env.STUDENT_VENMO === "1" ? ((env.VENMO_HANDLE || "").replace(/^@/, "") || null) : null;
  const stuBank = () => String(env.INVOICE_EMAIL || env.ADMIN_EMAIL || "") || null;
  // ---- income tax on top (Anthony, 26 Oct 2026). From TAX_FROM on, every price = base / (1 - TAX_RATE), so
  // LOCKqz keeps the base after setting aside income tax; the payer sees "Tax & fees (23%)" as its own line.
  // Bases: Zelle and bank transfer = the fee ($180 student, $5,000 professor); Venmo and PO =
  // STUDENT_OTHER_PRICE ($210) / PROF_OTHER_PRICE; card = STUDENT_CARD_PRICE / PROF_CARD_PRICE.
  // A payment counts by how it came: credit = amount x fee / that way's total (a $240 Zelle = $180 of a
  // student's fee; a $266.67 Venmo = $180). Payments received before TAX_FROM count 1:1, as before.
  const TAX_FROM = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z)?$/.test(String(env.TAX_FROM || "")) ? String(env.TAX_FROM) : "";
  const taxOn = () => !!TAX_FROM;
  const TAX_RATE = taxOn() ? Math.min(0.6, Math.max(0, Number(env.TAX_RATE) || 0)) : 0;
  const grossUp = x => Math.round(Number(x) * 100 / (1 - TAX_RATE)) / 100;
  const WAYS = ["zelle", "bank", "venmo", "card", "po"];
  const wayOf = via => { via = String(via || "").toLowerCase(); return via === "venmo" ? "venmo" : via === "stripe-card" ? "card" : via === "stripe-bank" ? "sbank" : via === "po" ? "po" : via === "bank" ? "bank" : "zelle"; };
  const isStu = code => /^LQS[A-Z0-9]{5}$/.test(String(code || ""));
  const baseOf = (kind, way) => {
    const n = (v, d) => Number(v) > 0 ? Number(v) : d, other = way === "venmo" || way === "po";
    if (kind === "student") return way === "card" ? n(env.STUDENT_CARD_PRICE, 210) : way === "sbank" ? n(env.STUDENT_BANK_PRICE, 181.45) : other && taxOn() ? n(env.STUDENT_OTHER_PRICE, 210) : STUDENT_FEE;
    return way === "card" ? n(env.PROF_CARD_PRICE, 5150) : way === "sbank" ? n(env.PROF_BANK_PRICE, 5005) : other && taxOn() ? n(env.PROF_OTHER_PRICE, PRICE) : PRICE;
  };
  const feeOf = kind => kind === "student" ? STUDENT_FEE : PRICE;
  // Whole-number totals (8 Nov 2026): students $200 Zelle / bank, $210 Venmo / card / PO; professors
  // $6,300 Zelle (PROF_ZELLE_TOTAL), $6,500 bank transfer (PROF_BANK_TOTAL), Venmo (PROF_TOTAL) and card (PROF_CARD_TOTAL). Tax & fees = TAX_RATE of the total. A way without a set total = base / (1 - TAX_RATE).
  // Students (8 Nov 2026): $210 by Venmo / card / PO, $200 by Zelle / bank transfer. A Venmo / card / PO payment
  // received before STUDENT_OTHER_FROM still counts against the total in force then (STUDENT_OTHER_TOTAL_PREV),
  // so nobody who already paid loses access when the price moves.
  const OTHER_FROM = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z)?$/.test(String(env.STUDENT_OTHER_FROM || "")) && Number(env.STUDENT_OTHER_TOTAL_PREV) > 0 ? String(env.STUDENT_OTHER_FROM) : "";
  // Professors: Zelle = PROF_ZELLE_TOTAL, bank transfer = PROF_BANK_TOTAL (each falls back to PROF_TOTAL); students: Zelle = bank = STUDENT_TOTAL.
  const setTotal = (kind, way, prev = false) => { const v = Number(kind === "student" ? (way === "zelle" || way === "bank" ? env.STUDENT_TOTAL : way === "sbank" ? 0 : prev && OTHER_FROM ? env.STUDENT_OTHER_TOTAL_PREV : env.STUDENT_OTHER_TOTAL)
                                                                       : (way === "card" ? env.PROF_CARD_TOTAL : way === "sbank" ? 0 : way === "zelle" && Number(env.PROF_ZELLE_TOTAL) > 0 ? env.PROF_ZELLE_TOTAL : way === "bank" && Number(env.PROF_BANK_TOTAL) > 0 ? env.PROF_BANK_TOTAL : env.PROF_TOTAL)); return v > 0 ? v : 0; };
  const totalOf = (kind, way, prev = false) => setTotal(kind, way, prev) || grossUp(baseOf(kind, way));
  const totalOfFull = (kind, way) => totalOf(kind, way);
  const factorOf = (kind, way, prev = false) => taxOn() ? feeOf(kind) / totalOf(kind, way, prev) : 1;
  const creditOf = (code, via, amount) => Number(amount) * factorOf(isStu(code) ? "student" : "professor", wayOf(via));
  // The same credit in SQL, for every SUM over payments.
  const CREDIT = () => { if (!taxOn()) return "amount";
    const f = (k, prev = false) => { const w = way => factorOf(k, way, prev).toFixed(12); return `(CASE lower(COALESCE(via,'')) WHEN 'venmo' THEN ${w("venmo")} WHEN 'stripe-card' THEN ${w("card")} WHEN 'stripe-bank' THEN ${w("sbank")} WHEN 'po' THEN ${w("po")} WHEN 'bank' THEN ${w("bank")} ELSE ${w("zelle")} END)`; };
    const stu = OTHER_FROM ? `(CASE WHEN COALESCE(received_at,'') < '${OTHER_FROM}' THEN ${f("student", true)} ELSE ${f("student")} END)` : f("student");
    return `(CASE WHEN COALESCE(received_at,'') < '${TAX_FROM}' THEN amount ELSE amount * (CASE WHEN length(code)=8 AND substr(code,1,3)='LQS' THEN ${stu} ELSE ${f("professor")} END) END)`; };
  const FULL = (sum, fee) => Number(sum) >= fee - 0.005;   // credits are fractions of cents
  // What each way costs for what is still owed (credit left): { total, base, tax }.
  const waysFor = (kind, left) => Object.fromEntries(WAYS.map(w => {
    const total = Math.max(0, Math.ceil(Number(left) / factorOf(kind, w) * 100 - 1e-6) / 100), base = Math.round(total * (1 - TAX_RATE) * 100) / 100;   // tax & fees = TAX_RATE of the total
    return [w, { total, base, tax: Math.round((total - base) * 100) / 100 }]; }));
  const taxInfo = () => taxOn() ? { rate: TAX_RATE, label: String(env.TAX_LABEL || "Tax & fees").slice(0, 40) } : null;
  // ---- Stripe: card + US bank account (ACH). Off until STRIPE_SECRET_KEY + STRIPE_WEBHOOK_SECRET are set.
  // Prices carry Stripe's fee so LOCKqz nets at least the base price: card 2.9% + 30c (student $200
  // nets $193.90; professor $5,150 nets $5,000.05), bank 0.8% capped at $5 (student $181.45 nets $180;
  // professor $5,005 nets $5,000). Only Stripe's signed webhook records a payment; the amount is Stripe's.
  const stripeOn = () => !!(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET);
  // Every way this payer can pay now, each at its own price: "$200 by Zelle, or $210 by card or Venmo"
  // (students: no bank transfer); professors "$6,300 by Zelle, or $6,500 by bank transfer, card or Venmo".
  const payVenmo = kind => kind === "student" ? stuVenmo() : ((env.VENMO_HANDLE || "").replace(/^@/, "") || null);
  // left: what is still due (a part already paid); none = the full price.
  const waysLine = (kind, left = null) => {
    const d$ = n => "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
    const totalOf = (k, w) => left == null ? totalOfFull(k, w) : waysFor(k, left)[w].total;
    // Students in card-only mode (STUDENT_CARD_ONLY with Stripe on) see only the card, as on the pay page.
    const cardOnly = kind === "student" && String(env.STUDENT_CARD_ONLY || "") === "1" && stripeOn();
    const zel = !cardOnly && (kind === "student" ? stuZelle() : env.ZELLE_TO) ? totalOf(kind, "zelle") : 0;
    const others = [kind !== "student" && (env.INVOICE_EMAIL || env.ADMIN_EMAIL) ? ["bank transfer", totalOf(kind, "bank")] : null,
      stripeOn() ? ["card", totalOf(kind, "card")] : null, !cardOnly && payVenmo(kind) ? ["Venmo", totalOf(kind, "venmo")] : null].filter(Boolean);
    const byPrice = new Map(); for (const [w, a] of others) byPrice.set(a, [...(byPrice.get(a) || []), w]);
    const orList = ws => ws.length > 1 ? ws.slice(0, -1).join(", ") + " or " + ws[ws.length - 1] : ws[0];
    return [zel ? `${d$(zel)} by Zelle` : null, ...[...byPrice].map(([a, ws]) => `${d$(a)} by ${orList(ws)}`)].filter(Boolean).join(", or ");
  };
  // The student install emails name the fee while it is on.
  const stuFee = () => feeOn() ? (waysLine("student") || null) : null;
  const cts = (v, d) => { const n = Math.round(Number(v || d) * 100); return n > 0 ? n : Math.round(d * 100); };
  // Cents to charge for what is still due (cents): the set price when nothing is paid yet, else the
  // remainder grossed up by Stripe's fee.
  const stripeCents = (kind, method, dueC) => {
    if (taxOn()) return dueC > 0 ? Math.max(50, Math.ceil(dueC / factorOf(kind, method === "card" ? "card" : "sbank") - 1e-6)) : 0;
    const fullC = Math.round((kind === "student" ? STUDENT_FEE : PRICE) * 100);
    const set = kind === "student" ? (method === "card" ? cts(env.STUDENT_CARD_PRICE, 210) : cts(env.STUDENT_BANK_PRICE, 181.45))
                                   : (method === "card" ? cts(env.PROF_CARD_PRICE, 5150) : cts(env.PROF_BANK_PRICE, 5005));
    if (dueC >= fullC) return set;
    if (dueC <= 0) return 0;
    return method === "card" ? Math.max(50, Math.ceil((dueC + 30) / 0.971)) : Math.min(Math.ceil(dueC / 0.992), dueC + 500);
  };
  // Stripe bank account (ACH) is OFF unless STRIPE_BANK="1": a consumer can return an ACH debit for up to
  // 60 days, while Zelle and a bank transfer the payer sends cannot be pulled back. Card stays on.
  const stripeBank = () => String(env.STRIPE_BANK || "0") === "1";
  const stripeInfo = (kind, dueC) => stripeOn() && dueC > 0 ? { card: stripeCents(kind, "card", dueC) / 100, bank: stripeBank() ? stripeCents(kind, "bank", dueC) / 100 : null } : null;
  // One payable Checkout Session per code at a time (two tabs / a double click must never let the payer
  // pay twice): the still-open session made in the last 30 minutes for the same amount, method and term is
  // handed out again; any other earlier session of that code is expired at Stripe before a new one is made.
  // Remembered as an events row (device_id "code:<code>", event "stripe_sess"): 1 read per checkout, 1 write
  // per new session (D1 Free), purged after 2 days.
  const STRIPE_REUSE_MS = 30 * 60000;
  // The Stripe API version LOCKqz's calls are written for (newer versions refuse payment_method_types on
  // Checkout Sessions; 2 Nov 2026). STRIPE_API_VERSION overrides it.
  const STRIPE_VERSION = String(env.STRIPE_API_VERSION || "2024-06-20");
  const stripeApi = async (path, form, extra = {}) => {
    const r = await fetch("https://api.stripe.com/v1/" + path, form ? { method: "POST", body: form,
      headers: { Authorization: "Bearer " + env.STRIPE_SECRET_KEY, "Stripe-Version": STRIPE_VERSION, "Content-Type": "application/x-www-form-urlencoded", ...extra } }
      : { headers: { Authorization: "Bearer " + env.STRIPE_SECRET_KEY, "Stripe-Version": STRIPE_VERSION } });
    const d = await r.json().catch(() => ({}));
    // A refused Stripe call is logged (Stripe's message only, never a key) so the reason is findable.
    if (!r.ok && form) db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind("stripe", null, null, "stripe_error", (path.split("/")[0] + ": " + String(d?.error?.message || r.status)).slice(0, 300), now()).run().catch(() => {});
    return { ok: r.ok, d };
  };
  const BUSY_PAYING = { error: "A card payment for this code is already being processed. Access turns on within a minute.", processing: true };
  async function stripeCheckout(args) {
    const { kind, method, code, term, dueC } = args, amt = stripeCents(kind, method, dueC), key = "code:" + code;
    const last = await db.prepare("SELECT id, detail, ts FROM events WHERE device_id=? AND event='stripe_sess' ORDER BY id DESC LIMIT 1").bind(key).first();
    let prev = null; try { prev = last ? JSON.parse(last.detail) : null; } catch {}
    if (prev && /^cs_[A-Za-z0-9_]+$/.test(String(prev.id || "")) && Date.now() - Date.parse(last.ts) < 24 * 3600000) {
      const same = prev.amt === amt && prev.method === method && String(prev.term) === String(term) && Date.now() - Date.parse(last.ts) < STRIPE_REUSE_MS;
      const g = await stripeApi("checkout/sessions/" + prev.id);
      // Paid and not recorded yet: Stripe's notice is on its way. One LOCKqz already recorded (and, to be paying
      // again, one that was refunded since) is over: a new checkout is made.
      if (g.ok && g.d.status === "complete" && !(await db.prepare("SELECT 1 AS x FROM payments WHERE txn=?").bind("stripe:" + String(g.d.payment_intent || g.d.id)).first())) return BUSY_PAYING;
      if (g.ok && g.d.status === "open") {
        if (same && g.d.url) return { url: g.d.url, amount: amt / 100, reused: true };
        const x = await stripeApi("checkout/sessions/" + prev.id + "/expire", new URLSearchParams());
        if (!x.ok) { const again = await stripeApi("checkout/sessions/" + prev.id); if (again.d?.status !== "expired") return again.d?.status === "complete" ? BUSY_PAYING : { error: "Card payments are not available right now. Try again in a minute." }; }
      }
      if (!g.ok && g.d?.error?.code !== "resource_missing") return { error: "Card payments are not available right now. Try again in a minute." };
    }
    const made = await stripeCreate(args, amt);
    if (!made.url) return made;
    const t = now();
    await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind(key, null, null, "stripe_sess", JSON.stringify({ id: made.id, url: made.url, amt, method, term: String(term) }), t).run();
    // Two requests at the same moment both made one: the first one recorded after the row this request saw wins,
    // the other is expired at once.
    const first = await db.prepare("SELECT detail FROM events WHERE device_id=? AND event='stripe_sess' AND id>? ORDER BY id ASC LIMIT 1").bind(key, last ? last.id : 0).first();
    let win = null; try { win = first ? JSON.parse(first.detail) : null; } catch {}
    if (win && win.id && win.id !== made.id && win.url) {
      await stripeApi("checkout/sessions/" + made.id + "/expire", new URLSearchParams());
      return { url: win.url, amount: win.amt / 100, reused: true };
    }
    return { url: made.url, amount: amt / 100 };
  }
  async function stripeCreate({ kind, method, code, email, term, back }, amt) {
    const f = new URLSearchParams({
      mode: "payment", "payment_method_types[0]": method === "card" ? "card" : "us_bank_account",
      "line_items[0][quantity]": "1", "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][unit_amount]": String(amt),
      "line_items[0][price_data][product_data][name]": `LOCKqz ${kind === "student" ? "student" : "professor"} · ${({1:"Spring",2:"Summer",3:"Fall"})[String(term).slice(4)] || ""} ${String(term).slice(0,4)}`.trim(),
      client_reference_id: code, "metadata[code]": code, "metadata[kind]": kind, "metadata[term]": String(term),
      "payment_intent_data[metadata][code]": code, "payment_intent_data[description]": "LOCKqz " + code,
      success_url: back + (back.includes("?") ? "&" : "?") + "stripe=" + method, cancel_url: back,
      expires_at: String(unixNow() + 2 * 3600) });   // never payable for long; reused for 30 min, expired when replaced
    // Student card: the card is saved (one Customer per email) and renews each Fall/Spring off-session (no
    // Stripe Billing: it costs 0.7% more). The pay page says so on the button and next to the price.
    if (kind === "student" && method === "card" && autoRenewOn()) {
      const cr = email ? await db.prepare("SELECT customer FROM card_renew WHERE email=?").bind(String(email).toLowerCase()).first().catch(() => null) : null;
      f.set("payment_intent_data[setup_future_usage]", "off_session"); f.set("metadata[save]", "1");
      if (cr && /^cus_[A-Za-z0-9]+$/.test(String(cr.customer || ""))) f.set("customer", cr.customer); else f.set("customer_creation", "always");
    }
    if (email && !f.has("customer")) f.set("customer_email", email);
    const { ok, d } = await stripeApi("checkout/sessions", f);
    return ok && d.url ? { url: d.url, id: String(d.id || ""), amount: amt / 100 } : { error: "Card payments are not available right now. Try again in a minute." };
  }
  // Stripe-Signature: t=<unix>,v1=<hex HMAC-SHA256 of "t.body"> (5 minutes tolerance).
  async function stripeVerified(header, rawText) {
    const parts = Object.fromEntries(String(header||"").split(",").map(x => x.split("=")).filter(x => x.length === 2 && x[0] === "t").map(x => [x[0], x[1]]));
    const v1 = String(header||"").split(",").filter(x => x.startsWith("v1=")).map(x => x.slice(3));
    const t = Number(parts.t); if (!t || Math.abs(unixNow() - t) > 300 || !v1.length) return false;
    const want = await hmacHex(String(env.STRIPE_WEBHOOK_SECRET), `${parts.t}.${rawText}`);
    return v1.some(v => sameHex(v, want));
  }
  // A paid Checkout Session, recorded like any other payment (txn = the PaymentIntent, so it counts once however
  // often and by whichever road it arrives: Stripe's notice, or LOCKqz asking Stripe itself).
  const sessionPaid = o => !!o && o.payment_status === "paid" && o.mode === "payment" && String(o.currency).toLowerCase() === "usd";
  async function creditSession(o) {
    const code = String(o.metadata?.code || o.client_reference_id || "");
    const res = await applyPayments([{ txn: "stripe:" + (o.payment_intent || o.id), amount: Number(o.amount_total) / 100, note: code,
      via: "stripe-" + ((o.payment_method_types || [])[0] === "us_bank_account" ? "bank" : "card"), payer: String(o.customer_details?.email || o.customer_email || "") }]);
    if (o.metadata?.save === "1" && o.customer && autoRenewOn() && res[0]?.ok && !(res[0].matched === null && !res[0].duplicate))
      try { await saveCard(code, String(o.customer), String(o.payment_intent || ""), res[0]); } catch {}
    return res[0];
  }
  // Access the moment the card is charged: Stripe's notice usually lands a few seconds after the payer is back on
  // LOCKqz's page (and is sent again only after minutes when one delivery fails). So whenever someone who started
  // a card checkout in the last hours still shows unpaid, LOCKqz asks Stripe about that checkout itself and
  // records the payment at once. 1 database read; Stripe is asked only while such a checkout exists, at most once
  // every 2 s per code and server instance. -> true when a payment was recorded by this call.
  const SETTLE_MS = 3 * 3600000;
  async function stripeSettle(code) {
    if (!stripeOn() || !code) return false;
    try {
      const last = await db.prepare("SELECT id, detail, ts FROM events WHERE device_id=? AND event='stripe_sess' ORDER BY id DESC LIMIT 1").bind("code:" + code).first();
      if (!last || !(Date.now() - Date.parse(last.ts) < SETTLE_MS)) return false;
      let sess = null; try { sess = JSON.parse(last.detail); } catch {}
      if (!sess || !/^cs_[A-Za-z0-9_]+$/.test(String(sess.id || ""))) return false;
      const t = Date.now(); if (t - (SETTLE_MEM.get(code) || 0) < 2000) return false;
      if (SETTLE_MEM.size > 5000) SETTLE_MEM.clear();
      SETTLE_MEM.set(code, t);
      const g = await stripeApi("checkout/sessions/" + sess.id);
      if (!(g.ok && g.d.status === "complete" && sessionPaid(g.d)) || String(g.d.metadata?.code || g.d.client_reference_id || "") !== code) return false;
      const r = await creditSession(g.d);
      if (r && r.duplicate) SETTLE_MEM.set(code, t + 600000);   // already recorded (e.g. refunded since): not asked again for 10 minutes
      return !!(r && r.ok && !r.duplicate);
    } catch { return false; }
  }
  // Paid, asking Stripe when a card checkout of this student may have been paid a moment ago.
  async function studentPaidNow(email) {
    if (await studentPaid(email)) return true;
    if (!stripeOn()) return false;
    email = String(email || "").trim().toLowerCase(); if (!email) return false;
    const c = await db.prepare("SELECT code FROM pay_codes_students WHERE email=?").bind(email).first();
    return !!(c && await stripeSettle(c.code)) && studentPaid(email);
  }
  const feeOn = () => { const from = String(env.STUDENT_FEE_FROM || ""); return /^\d{4}-\d{2}-\d{2}$/.test(from) && laToday() >= from; };
  // ---- terms: USC's academic calendar (usc.edu/academic-calendar), codes YYYY1/2/3 ----
  // [first day of classes, last day of finals (summer: last day of classes)]. Access paid for a term
  // lasts through its last day; after that the person is unpaid until they pay for the next term.
  // Years not listed use typical USC dates until the table is updated.
  const TERMS = { "20263": ["2026-08-24","2026-12-16"], "20271": ["2027-01-11","2027-05-12"], "20272": ["2027-05-19","2027-08-10"],
    "20273": ["2027-08-23","2027-12-15"], "20281": ["2028-01-10","2028-05-10"], "20282": ["2028-05-17","2028-08-08"],
    "20283": ["2028-08-21","2028-12-13"], "20291": ["2029-01-08","2029-05-09"], "20292": ["2029-05-16","2029-08-07"] };
  // A school with its own calendar sets TERM_DATES (JSON, the same shape: {"20271":["2027-01-19","2027-05-08"]}).
  // Its terms replace the ones above; an entry that is not two dates in order is left out.
  try { const own = JSON.parse(env.TERM_DATES || "null"), D = /^\d{4}-\d{2}-\d{2}$/;
    if (own && typeof own === "object") for (const [c, v] of Object.entries(own))
      if (/^\d{4}[123]$/.test(c) && Array.isArray(v) && v.length === 2 && D.test(v[0]) && D.test(v[1]) && v[0] < v[1]) TERMS[c] = [v[0], v[1]]; } catch {}
  const termDates = code => { code = String(code); return TERMS[code] || ({ 1:[`${code.slice(0,4)}-01-10`,`${code.slice(0,4)}-05-14`], 2:[`${code.slice(0,4)}-05-18`,`${code.slice(0,4)}-08-12`], 3:[`${code.slice(0,4)}-08-22`,`${code.slice(0,4)}-12-18`] })[code.slice(4)]; };
  const nextTerm = code => { const y = +String(code).slice(0,4), t = +String(code).slice(4); return t < 3 ? `${y}${t+1}` : `${y+1}1`; };
  const prevTerm = code => { const y = +String(code).slice(0,4), t = +String(code).slice(4); return t > 1 ? `${y}${t-1}` : `${y-1}3`; };
  const termEndOf = term => termDates(term)[1];
  const termEnd = () => termEndOf(curTerms()[0]);
  // After the last day of a term a payment is for the next term; termStartOf = its first day of classes.
  const classesEndOf = term => termDates(term)[1];
  const termStartOf = term => termDates(term)[0];
  // The term in session today, else the next one to start (used for renewal emails).
  const payTerm = (day = laToday()) => { let c = `${+day.slice(0,4) - 1}3`; for (let i = 0; i < 8; i++) { if (day <= termDates(c)[1]) return c; c = nextTerm(c); } return c; };
  const PAY_AHEAD_DAYS = 42;   // ~6 weeks before a term starts, a payment from someone already paid up -- or made in the last 2 weeks of classes -- counts for the next term (and still for what is left of this one)
  const ahead = () => { const [, nxt] = curTerms(); return laToday() >= new Date(Date.parse(termStartOf(nxt) + "T00:00:00Z") - PAY_AHEAD_DAYS * 86400000).toISOString().slice(0,10); };
  const inGap = () => laToday() > classesEndOf(curTerms()[0]);
  // Which term a new payment counts for, given what this code already paid this term (H7).
  // studentStatus and professor activation also honor a next-term payment for what is left of the current term.
  const nearEnd = () => { const ce = Date.parse(classesEndOf(curTerms()[0]) + "T00:00:00Z"), t = Date.parse(laToday() + "T00:00:00Z"); return ce - t <= 14 * 86400000; };
  const payTermFor = (paidThisTerm, price) => { const [cur, nxt] = curTerms(); return inGap() || (ahead() && (FULL(paidThisTerm, price) || (nearEnd() && !(Number(paidThisTerm) > 0)))) ? nxt : cur; };   // a balance on a part-paid term stays on that term
  const PAY_URL = SITE_URL + "/pay";
  // Pay links carry t = HMAC(email): only the owner of an email (the link reaches them from their own LOCKqz app
  // or their inbox) or the admin can see that email's memo code and payment status (Anthony, 26 Oct).
  const statusToken = async email => (await hmacHex(String(env.ROT_SECRET || env.TEACHER_KEY || "lqz-fallback"), "lqz-pay-status:" + String(email||"").trim().toLowerCase())).slice(0, 32);
  const payLink = async (email, extra = "") => `${PAY_URL}?email=${encodeURIComponent(String(email).toLowerCase())}&t=${await statusToken(email)}${extra}`;
  const payOk = async (email, t) => !!(me && (me.admin || String(me.email||"").toLowerCase() === String(email||"").trim().toLowerCase())) || (!!t && sameHex(String(t), await statusToken(email)));
  // The Gmail script's key: PAY_SECRET if set, else derived from the server's own secret (the admin
  // copies it from Admin -> Payments into the script once). Nothing new to configure in Cloudflare.
  // LOCKqz's clock is the Gmail script (Pages has no cron): /cron about every 10 min (exam emails, T-70 check-ins),
  // /pay/tick about hourly (renewals, card renewals, pay reminders). Each call is kept (one row each, sync_nudges
  // 'clock'/<job>) so the admin sees at once when the script stops.
  const clockMark = job => db.prepare("INSERT OR REPLACE INTO sync_nudges (ou,qi,at) VALUES ('clock',?,?)").bind(job, now()).run().catch(() => {});
  // now: the server's time of the reading. The admin's page judges the clock as of the reading, so a page left open for
  // hours never calls a running clock stopped.
  const clockState = async () => ({ ...Object.fromEntries(((await db.prepare("SELECT qi, at FROM sync_nudges WHERE ou='clock'").all().catch(() => ({ results: [] }))).results || []).map(r => [r.qi, r.at])), now: now() });
  const paySecret = async () => env.PAY_SECRET ? String(env.PAY_SECRET) : ((env.ROT_SECRET || env.TEACHER_KEY) ? "lqp_" + (await hmacHex(String(env.ROT_SECRET || env.TEACHER_KEY), "lockqz-pay-notify")).slice(0, 40) : "");
  // limitIp: the public /pay/start passes the caller's IP, so random emails cannot write unlimited rows.
  async function studentCode(email, limitIp = null) {
    email = String(email||"").trim().toLowerCase(); if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return null;
    const ex = await db.prepare("SELECT code FROM pay_codes_students WHERE email=?").bind(email).first();
    if (ex) return ex.code;
    if (limitIp) {
      if (!(await ipRoom("pay_code", IP_PAY_CODE))) return { limited: true };
    }
    for (let i = 0; i < 5; i++) {
      const code = "LQS" + rid(5).toUpperCase().replace(/[^A-Z0-9]/g, "X");
      const r = await db.prepare("INSERT OR IGNORE INTO pay_codes_students (email,code) VALUES (?,?)").bind(email, code).run();
      stMemo.delete(email);
      if (r.meta.changes) return code;
      const again = await db.prepare("SELECT code FROM pay_codes_students WHERE email=?").bind(email).first(); if (again) return again.code;
    }
    return null;
  }
  // Voided payments and alerts waiting for the admin's review never count (H12, H9).
  const COUNTS = "COALESCE(matched,'') NOT IN ('void','review')";
  const paidSum = async (code, term) => Number((await db.prepare(`SELECT COALESCE(SUM(${CREDIT()}),0) AS s FROM payments WHERE code=? AND term=? AND ${COUNTS}`).bind(code, term).first())?.s || 0);
  // Paid = this term's fee paid, or (in the weeks before the next term / after classes end) the next term's.
  // Read once per request (the pay page and /password ask several times in one call); dropped whenever this
  // request writes a payment or makes a pay code.
  const stMemo = new Map();
  async function studentStatus(email) {
    email = String(email||"").trim().toLowerCase();
    if (stMemo.has(email)) return { ...stMemo.get(email) };
    const out = await studentStatusRead(email);
    if (email) stMemo.set(email, out);
    return { ...out };
  }
  async function studentStatusRead(email) {
    const [cur, nxt] = curTerms();
    if (!email) return { paid: !feeOn(), received: 0, term: cur, code: null };
    const c = await db.prepare("SELECT code FROM pay_codes_students WHERE email=?").bind(email).first();
    const sums = { [cur]: 0, [nxt]: 0 }, money = { [cur]: 0, [nxt]: 0 };
    if (c) for (const r of (await db.prepare(`SELECT term, COALESCE(SUM(${CREDIT()}),0) AS s, COALESCE(SUM(amount),0) AS m FROM payments WHERE code=? AND term IN (?,?) AND ${COUNTS} GROUP BY term`).bind(c.code, cur, nxt).all()).results) { sums[r.term] = Number(r.s); money[r.term] = Number(r.m); }
    const early = ahead() || inGap();
    // After a term's last day its payment no longer counts (access ends with the term).
    const paidTerm = (!inGap() && FULL(sums[cur], STUDENT_FEE)) || (early && FULL(sums[nxt], STUDENT_FEE));
    const term = payTermFor(sums[cur], STUDENT_FEE);
    return { paid: !feeOn() || paidTerm, received: sums[term], money: money[term], term, code: c ? c.code : null };
  }
  async function studentPaid(email) {
    if (!feeOn()) return true;
    email = String(email||"").trim().toLowerCase(); if (!email) return false;
    const staff = await db.prepare("SELECT 1 FROM teachers WHERE email=? AND (role='admin' OR verified=1)").bind(email).first();
    if (staff || isExempt(env, email)) return true;             // professors, the admin and trial testers never pay the student fee
    return (await studentStatus(email)).paid;
  }
  // Many students at once (the gate's /live): the set of emails that may take the quiz (paid this term,
  // or staff). 3 reads total, any number of emails.
  async function paidEmails(list) {
    const ems = [...new Set(list.map(e => String(e||"").trim().toLowerCase()).filter(e => e.includes("@")))];
    const ok = new Set(); if (!ems.length) return ok;
    if (!feeOn()) { ems.forEach(e => ok.add(e)); return ok; }
    const j = JSON.stringify(ems), [cur, nxt] = curTerms(), early = ahead() || inGap();
    ems.forEach(e => { if (isExempt(env, e)) ok.add(e); });
    // Staff (professors, the admin): one pass over the small teachers table, matched here (the old
    // lower(email) IN json_each(...) read that same table plus one row per student).
    const want = new Set(ems);
    (await db.prepare("SELECT lower(email) AS e FROM teachers WHERE role='admin' OR verified=1").all()).results.forEach(r => { if (want.has(r.e)) ok.add(r.e); });
    // One pass: email -> pay code -> this term's (and, only when it can count, next term's) credit.
    const useCur = !inGap(), useNxt = early;
    if (!useCur && !useNxt) return ok;
    const sumOf = () => `(SELECT COALESCE(SUM(${CREDIT()}),0) FROM payments x WHERE x.code=p.code AND x.term=? AND ${COUNTS})`;
    const r = (await db.prepare(`SELECT p.email AS email, ${useCur ? sumOf() : "0"} AS sc, ${useNxt ? sumOf() : "0"} AS sn FROM json_each(?) j CROSS JOIN pay_codes_students p ON p.email=j.value`)
      .bind(...(useCur ? [cur] : []), ...(useNxt ? [nxt] : []), j).all()).results;
    for (const x of r) if ((useCur && FULL(Number(x.sc) || 0, STUDENT_FEE)) || (useNxt && FULL(Number(x.sn) || 0, STUDENT_FEE))) ok.add(x.email);
    return ok;
  }
  async function paidEmailsCached(list, quiz) {
    const ttl = Number(env.PAID_CACHE_MS ?? PAID_TTL); if (!(ttl > 0)) return paidEmails(list);   // tests: 0 = off
    const t = Date.now(), ems = [...new Set(list.map(e => String(e||"").trim().toLowerCase()).filter(e => e.includes("@")))];
    const ok = new Set(); if (!ems.length) return ok;
    const ck = new Request(`${await cacheBase()}/__lqz_cache/paid/${encodeURIComponent(quiz)}`);
    let shared = {};
    try { if (typeof caches !== "undefined" && caches.default) { const h = await caches.default.match(ck); if (h) shared = await h.json() || {}; } } catch {}
    const until = e => Math.max(PAID_MEM.get(e) || 0, Number(shared[e]) || 0);
    const todo = ems.filter(e => { if (until(e) > t) { ok.add(e); return false; } return true; });
    if (!todo.length) return ok;
    for (const e of await paidEmails(todo)) { ok.add(e); PAID_MEM.set(e, t + ttl); shared[e] = t + ttl; }
    if (PAID_MEM.size > 20000) PAID_MEM.clear();
    for (const e of Object.keys(shared)) if (!(Number(shared[e]) > t)) delete shared[e];
    try { if (typeof caches !== "undefined" && caches.default) await caches.default.put(ck, new Response(JSON.stringify(shared), { headers: { "Content-Type": "application/json", "Cache-Control": `max-age=${Math.ceil(ttl / 1000)}` } })); } catch {}
    return ok;
  }
  // Unique Zelle amount (OFF unless ZELLE_UNIQUE="1"; Anthony chose one price + memo): each unpaid student
  // gets $fee + $0.01..$9.99 for the term, so a Zelle with no memo still says who paid. Freed once paid.
  const zelleUnique = () => String(env.ZELLE_UNIQUE || "0") === "1" && !taxOn();
  const slotAmt = c => Math.round(STUDENT_FEE * 100 + c) / 100;
  async function zelleAmount(code, term) {
    const has = await db.prepare("SELECT cents FROM pay_slots WHERE term=? AND code=?").bind(term, code).first();
    if (has) return slotAmt(has.cents);
    const used = new Set((await db.prepare("SELECT cents FROM pay_slots WHERE term=?").bind(term).all()).results.map(r => Number(r.cents)));
    for (let c = 1, tries = 0; c < 1000 && tries < 3; c++) {
      if (c % 100 === 0 || used.has(c)) continue;
      tries++;
      await db.prepare("INSERT OR IGNORE INTO pay_slots (term,cents,code,at) VALUES (?,?,?,?)").bind(term, c, code, now()).run();
      const mine = await db.prepare("SELECT cents FROM pay_slots WHERE term=? AND code=?").bind(term, code).first();
      if (mine) return slotAmt(mine.cents);
    }
    return null;   // all taken: the memo is needed
  }
  // A payment with no memo (PAY_NAME_MATCH = "1"): the payer's name as the bank or Venmo gives it. It counts
  // for a student only when it is exactly the student price by that way, and the payer's first and last
  // name are the first and last name Brightspace has for exactly ONE student who has a pay code and has paid
  // nothing this term (middle names are left out on both sides). A parent's name, two such students, any
  // other amount, an alert held for review: not guessed, it waits in Admin -> Payments as before.
  // pay_names (migrate_046) holds each such student's "first|last", written the first time their pay page
  // is asked for (one indexed read; one row once per student), so a payment is matched by index.
  const nameMatch = () => String(env.PAY_NAME_MATCH || "0") === "1";
  // Accents are dropped and letters with no plain form spelled out, so Brightspace's "José Muñoz" and the
  // bank's "JOSE MUNOZ" are one name; a Jr / Sr / II / III / IV at the end is not the last name.
  const NAME_PLAIN = { "\u0142": "l", "\u00f8": "o", "\u00e6": "ae", "\u0153": "oe", "\u00df": "ss", "\u0111": "d", "\u00f0": "d", "\u00fe": "th", "\u0131": "i" };
  const nameToks = s => String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[\u0142\u00f8\u00e6\u0153\u00df\u0111\u00f0\u00fe\u0131]/g, c => NAME_PLAIN[c])
    .replace(/[^a-z\s'-]/g, " ").split(/\s+/).map(t => t.replace(/^['-]+|['-]+$/g, "")).filter(t => t.length > 1);
  const NAME_SUFFIX = /^(jr|sr|ii|iii|iv)$/;
  const noSuffix = (t, keep) => { t = t.slice(); while (t.length > keep && NAME_SUFFIX.test(t[t.length - 1])) t.pop(); return t; };
  const nameKey = s => {   // "First Middle Last", "Last, First Middle" or "First Last, Jr." -> "first|last"
    s = String(s || "");
    const i = s.indexOf(",");
    if (i >= 0 && nameToks(s.slice(i + 1)).some(t => !NAME_SUFFIX.test(t))) {
      const l = noSuffix(nameToks(s.slice(0, i)), 1), f = nameToks(s.slice(i + 1)); return f.length && l.length ? f[0] + "|" + l[l.length - 1] : ""; }
    const t = noSuffix(nameToks(i >= 0 ? s.slice(0, i) : s), 2); return t.length >= 2 && t.length <= 6 ? t[0] + "|" + t[t.length - 1] : "";
  };
  async function rememberName(email) {
    if (!nameMatch() || !email) return;
    if (await db.prepare("SELECT 1 AS x FROM pay_names WHERE email=?").bind(email).first()) return;
    const r = await db.prepare("SELECT name FROM roster WHERE email=? AND name IS NOT NULL AND name<>'' LIMIT 1").bind(email).first();
    const k = r ? nameKey(r.name) : "";
    if (k) await db.prepare("INSERT OR REPLACE INTO pay_names (email,nkey) VALUES (?,?)").bind(email, k).run().catch(e => { if (!WRITE_CAP(e)) throw e; });
  }
  async function nameOwner(payer) {
    const k = nameKey(payer); if (!k) return null;
    const rows = (await db.prepare("SELECT n.email, s.code FROM pay_names n JOIN pay_codes_students s ON s.email = n.email WHERE n.nkey=? LIMIT 6").bind(k).all()).results;
    if (!rows.length || rows.length > 5) return null;
    const open = [];
    for (const r of rows) { const st = await studentStatus(r.email); if (!st.paid && !(st.received > 0)) open.push(r.code); }
    return open.length === 1 ? open[0] : null;
  }
  // Apps older than 0.6.5 only open LOCKqz pages on lockqz.pages.dev (the address before lockqz.com):
  // they get that address, which still serves the same site.
  const OLD_SITE = "https://lockqz.pages.dev";
  // Apps older than 0.6.12 say "Pay $<amount> for LOCKqz this semester ...": they get every price in that
  // place ("$200 by Zelle, or $210 by card or Venmo"), not the $180 base price.
  const oldAppPay = (info, dev) => { if (info && info.line && !(dev && newerOrSame(dev.version, "0.6.12"))) info.amount = String(info.line).replace(/^\$/, ""); return info; };
  const oldAppUrl = (info, dev) => { if (info && info.url && dev && !newerOrSame(dev.version, "0.6.5")) info.url = String(info.url).replace(SITE_URL, OLD_SITE); return info; };
  async function payInfo(email, limitIp = null, slot = false) {
    const code = await studentCode(email, limitIp);
    if (code && typeof code === "object") return code;   // { limited: true }
    let zelle_amount = null;
    if (slot && zelleUnique() && feeOn() && stuZelle() && email) { const st = await studentStatus(email); if (!st.paid && !(st.received > 0)) zelle_amount = await zelleAmount(code, st.term); }
    if (email && typeof code === "string" && feeOn() && !(await studentStatus(email)).paid) await rememberName(String(email).trim().toLowerCase());
    const got = email ? (await studentStatus(email)).received : 0;
    const due = Math.round(STUDENT_FEE * 100) - Math.round(got * 100);
    const cardOnly = String(env.STUDENT_CARD_ONLY||"") === "1" && stripeOn();   // students: card only, once Stripe is configured
    return { amount: STUDENT_FEE, code, venmo: cardOnly ? null : stuVenmo(), zelle: cardOnly ? null : stuZelle(), bank: null, po: null, zelle_amount: cardOnly ? null : zelle_amount, stripe: stripeInfo("student", due),
             tax: taxInfo(), ways: taxOn() ? waysFor("student", Math.max(0, STUDENT_FEE - got)) : null, bank_auto: true,
             card_renew: autoRenewOn() && stripeInfo("student", due) ? cardFullCents() / 100 : null,
             line: waysLine("student", got > 0 ? Math.max(0, STUDENT_FEE - got) : null) || null,   // the apps' pay message: each way at its price
             url: email ? await payLink(email) : PAY_URL };
  }
  // Memo codes typed by people: "lqs-ab12c", "LQS AB12C", "LQ AB12C". Student (LQS+5) first, then
  // professor (LQ+5; an older professor code may itself start with S).
  const memoCode = text => {
    const t = String(text||"").toUpperCase();
    let m = t.match(/(?<![A-Z0-9])LQ[\s-]?S[\s-]?([A-Z0-9]{5})(?![A-Z0-9])/);
    if (m) return "LQS" + m[1];
    m = t.match(/(?<![A-Z0-9])LQ[\s-]?([A-Z0-9]{5})(?![A-Z0-9])/);
    return m ? "LQ" + m[1] : null;
  };
  // Record payments (idempotent by txn = the provider's transaction id when the script could read it)
  // and apply them. Batched for /pay/notify: ~8 queries for 100 alerts (D1 Free: 50 per request).
  async function applyPayments(list) {
    const out = new Array(list.length).fill(null), items = [];
    list.forEach((p, i) => {
      p = p && typeof p === "object" ? p : {};
      const txn = String(p.txn||"").slice(0,120), amount = Number(p.amount), review = p.needs_review === true;
      if (!txn || !(review ? amount >= 0 || p.amount == null : amount > 0) || amount > 100000) { out[i] = { ok:false, error:"bad payment" }; return; }
      const alt = p.msg ? "gmail:" + String(p.msg).slice(0, 100) : null;   // same alert under its Gmail id
      items.push({ i, txn, alt, amount: Number.isFinite(amount) ? amount : 0, review, code: memoCode(`${p.note||""} ${p.subject||""}`),
        email: (String(p.note||"").match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/) || [])[0] || null,
        via: String(p.via||"").slice(0,20), payer: String(p.payer||"").slice(0,120), note: String(p.note||"").slice(0,300), why: str(p.review_reason, 120),
        want: /^\d{4}[123]$/.test(String(p.want_term || "")) ? String(p.want_term) : null });
    });
    const seen = new Set(), keys = [...new Set(items.flatMap(x => [x.txn, x.alt]).filter(Boolean))];
    for (const part of chunk(keys, 99)) (await db.prepare(`SELECT txn FROM payments WHERE txn IN (${placeholders(part.length)})`).bind(...part).all()).results.forEach(r => seen.add(r.txn));
    const fresh = [];
    for (const x of items) { if (seen.has(x.txn) || (x.alt && seen.has(x.alt))) out[x.i] = { ok:true, duplicate:true }; else { seen.add(x.txn); fresh.push(x); } }
    // Memo with an email instead of a code: that student's code (created if needed, at most 10 per call).
    const needEm = [...new Set(fresh.filter(x => !x.code && x.email).map(x => x.email.toLowerCase()))];
    const emCode = new Map();
    for (const part of chunk(needEm, 99)) (await db.prepare(`SELECT email, code FROM pay_codes_students WHERE email IN (${placeholders(part.length)})`).bind(...part).all()).results.forEach(r => emCode.set(r.email, r.code));
    let made = 0;
    for (const e of needEm) if (!emCode.has(e) && made++ < 10) { const c = await studentCode(e); if (typeof c === "string") emCode.set(e, c); }
    fresh.forEach(x => { if (!x.code && x.email) x.code = emCode.get(x.email.toLowerCase()) || null; });
    // No memo: a unique Zelle amount ($fee + 0.01..9.99) names the student who was given it.
    const [cur0, nxt0] = curTerms();
    const slotC = x => { const c = Math.round(x.amount * 100) - Math.round(STUDENT_FEE * 100); return !x.code && !x.review && c > 0 && c < 1000 && c % 100 ? c : null; };
    const want = [...new Set(fresh.map(slotC).filter(Boolean))];
    if (want.length && zelleUnique()) {
      const byC = new Map();
      for (const r of (await db.prepare(`SELECT cents, code FROM pay_slots WHERE term IN (?,?) AND cents IN (${placeholders(want.length)})`).bind(cur0, nxt0, ...want).all()).results)
        byC.set(Number(r.cents), byC.has(Number(r.cents)) && byC.get(Number(r.cents)) !== r.code ? null : r.code);   // same cents in both terms = ambiguous
      fresh.forEach(x => { const c = slotC(x); if (c && byC.get(c)) { x.code = byC.get(c); x.note = `${x.note} [amount match]`.trim().slice(0, 300); } });
    }
    // Still no code: the payer's name (see nameOwner). One payment per name per call.
    if (nameMatch() && feeOn()) {
      const usedNames = new Set();
      for (const x of fresh) {
        if (x.code || x.review || !x.payer || (x.via !== "zelle" && x.via !== "venmo")) continue;
        if (Math.abs(x.amount - totalOf("student", x.via)) > 0.005) continue;
        const k = nameKey(x.payer); if (!k || usedNames.has(k)) continue;
        const c = await nameOwner(x.payer);
        if (c) { usedNames.add(k); x.code = c; x.note = `${x.note} [name match: ${x.payer}]`.trim().slice(0, 300); }
      }
    }
    // What each code already paid this term, next and the one after (for the term each new payment counts for).
    const [cur, nxt] = curTerms(), nn = nextTerm(nxt), codes = [...new Set(fresh.map(x => x.code).filter(Boolean))], sums = new Map();
    for (const part of chunk(codes, 96)) (await db.prepare(`SELECT code, term, COALESCE(SUM(${CREDIT()}),0) AS s FROM payments WHERE code IN (${placeholders(part.length)}) AND term IN (?,?,?) AND ${COUNTS} GROUP BY code, term`).bind(...part, cur, nxt, nn).all()).results.forEach(r => sums.set(r.code + "|" + r.term, Number(r.s)));
    const priceOf = c => /^LQS[A-Z0-9]{5}$/.test(c) ? STUDENT_FEE : PRICE;
    const rows = [], t = now();
    for (const x of fresh) {
      // want = the term a card renewal was charged for (never from /pay/notify): it counts there, if that term is open.
      x.term = x.code ? (x.want && [cur, nxt, nn].includes(x.want) ? x.want : payTermFor(sums.get(x.code + "|" + cur) || 0, priceOf(x.code))) : cur;
      // Overpaid (e.g. two card checkouts both paid, or card + Zelle): a payment for a term that is already
      // paid in full counts for the next term instead (at most 2 terms ahead), never lost. Tagged in the
      // note so Admin -> Payments shows it (the admin may refund it instead: Void, then refund at the source).
      if (x.code && !x.review) {
        const from = x.term;
        while (x.term !== nn && FULL(sums.get(x.code + "|" + x.term) || 0, priceOf(x.code))) x.term = nextTerm(x.term);
        if (x.term !== from) { x.carried = from; x.note = `${x.note} [overpaid ${from}: counts for ${x.term}]`.trim().slice(0, 300); }
      }
      if (x.code && !x.review) sums.set(x.code + "|" + x.term, (sums.get(x.code + "|" + x.term) || 0) + creditOf(x.code, x.via, x.amount));
      rows.push([x.txn, x.code, x.amount, x.via, x.payer, x.why ? `${x.note} [review: ${x.why}]`.slice(0, 400) : x.note, x.term, t, x.review ? "review" : null]);
    }
    await runBatches(db, multiInsert(db, "INSERT OR IGNORE INTO payments (txn,code,amount,via,payer,note,term,received_at,matched)", 9, rows));
    stMemo.clear();
    // Settle: students are paid by their sums (computed on read); professors get activated.
    const stu = codes.filter(c => /^LQS[A-Z0-9]{5}$/.test(c)), prof = codes.filter(c => !/^LQS[A-Z0-9]{5}$/.test(c));
    const stuEmail = new Map(), profId = new Map();
    for (const part of chunk(stu, 99)) (await db.prepare(`SELECT code, email FROM pay_codes_students WHERE code IN (${placeholders(part.length)})`).bind(...part).all()).results.forEach(r => stuEmail.set(r.code, r.email));
    for (const part of chunk(prof, 99)) (await db.prepare(`SELECT code, teacher_id FROM pay_codes WHERE code IN (${placeholders(part.length)})`).bind(...part).all()).results.forEach(r => profId.set(r.code, r.teacher_id));
    const acts = [];
    for (const x of fresh) {
      const total = x.code ? (sums.get(x.code + "|" + x.term) || 0) : 0;
      let res = { matched: null };
      if (x.review) res = { matched: null, review: true };
      else if (x.code && stuEmail.has(x.code)) { res = { matched: "student", email: stuEmail.get(x.code), paid: FULL(total, STUDENT_FEE), total, term: x.term };
        if (res.paid) acts.push(db.prepare("DELETE FROM pay_slots WHERE code=?").bind(x.code)); }
      else if (x.code && profId.has(x.code)) {
        const done = FULL(total, PRICE); res = { matched: "professor", paid: done, total, term: x.term };
        if (done) acts.push(db.prepare("UPDATE teachers SET active_until=? WHERE id=? AND (active_until IS NULL OR active_until<?)").bind(termEndOf(x.term), profId.get(x.code), termEndOf(x.term)));
      }
      out[x.i] = { ok: true, ...res, ...(x.carried ? { carried_from: x.carried } : {}) };
    }
    await runBatches(db, acts);
    return out;
  }
  async function renewalTick() {
    if (!mailOn(env)) return { sent: 0, why: "mail off" };
    const day = laToday(), cur = payTerm(day), [start] = termDates(cur), prev = prevTerm(cur);
    // Window: from 7 days before the term starts to 14 days after.
    const ms = d => Date.parse(d + "T12:00:00Z"), dd = (ms(day) - ms(start)) / 864e5;
    if (dd < -7 || dd > 14) return { sent: 0, why: "not renewal time", term: cur };
    const so = studentOpen("lower(s.email)");   // a student only from a class LOCKqz is on for (owner, 22 Nov 2026)
    const due = (await db.prepare(`SELECT DISTINCT s.email AS email, 'student' AS kind, s.code AS code FROM payments p JOIN pay_codes_students s ON s.code=p.code
        WHERE p.term=? AND s.email NOT IN (SELECT email FROM renew_optout) AND s.email NOT IN (SELECT email FROM renew_sent WHERE term=?)
        AND s.code NOT IN (SELECT code FROM payments WHERE term=? AND code IS NOT NULL)${so.sql}
      UNION SELECT DISTINCT t.email, 'professor', c.code FROM payments p JOIN pay_codes c ON c.code=p.code JOIN teachers t ON t.id=c.teacher_id
        WHERE p.term=? AND lower(t.email) NOT IN (SELECT email FROM renew_optout) AND lower(t.email) NOT IN (SELECT email FROM renew_sent WHERE term=?)
        AND (t.active_until IS NULL OR t.active_until < ?) LIMIT 8`).bind(prev, cur, cur, ...so.args, prev, cur, termEndOf(cur)).all()).results;   // 8 an hour: one call stays inside Workers Free's 50 database calls
    let sent = 0;
    for (const r of due) {
      const email = String(r.email).toLowerCase(), kind = r.kind === "student" ? "student" : "professor";
      const link = kind === "student" ? await payLink(email) : DASH_URL + "/";
      const co = kind === "student" && String(env.STUDENT_CARD_ONLY || "") === "1" && stripeOn();   // card only: no memo needed
      const zel = !co && (kind === "student" ? stuZelle() : env.ZELLE_TO), venmo = !co && payVenmo(kind), prices = waysLine(kind);
      const text = `LOCKqz renews for ${termName(cur)}.\n\n${kind === "student" ? "Pay here" : "Pay on your LOCKqz dashboard"}: ${link}\n\n`
        + `${prices ? prices + "." : ""}${zel || venmo ? ` Memo for Zelle${venmo ? " or Venmo" : ""}: ${r.code}.` : ""}\n\n`
        + `Access turns on as soon as the payment arrives and lasts until ${fmtDay(termEndOf(cur))}.\n\nStop these emails: ${await payLink(email, "&renew=off")}`;
      // Written down first, sent second: one renewal email per person per term, whatever fails afterwards.
      if (Number((await db.prepare("INSERT OR IGNORE INTO renew_sent (email,term,at) VALUES (?,?,?)").bind(email, cur, now()).run())?.meta?.changes) !== 1) continue;
      try { await mailOut(email, "Renew LOCKqz", text, {}, "auto"); sent++; }
      catch (e) { await db.prepare("DELETE FROM renew_sent WHERE email=? AND term=?").bind(email, cur).run().catch(() => {}); break; }   // not sent (mail budget): next hour
    }
    return { sent, term: cur };
  }
  // ---- Student card auto-renew (Anthony, 27 Oct 2026) ----
  // A student card payment through Checkout saves the card (Customer + setup_future_usage=off_session; no Stripe
  // Billing, which costs 0.7% more). EVERY term (Fall, Spring and Summer), /pay/tick (the Gmail script, hourly):
  //  1. arms each saved card for the term's renewal (NO reminder email -- not legally required, Anthony 27 Oct).
  //  2. charges the card off-session on the first day a payment counts for the term (term start - PAY_AHEAD_DAYS,
  //     ahead()), so access is ready on day one. Idempotency key per email + term + attempt + amount: a retried
  //     call can never charge twice. Metadata = Checkout's (code, kind, term) + renew=1, so the webhook credits
  //     it too (payment_intent.succeeded) and refunds/disputes void it.
  //  3. a failed charge (declined / bank wants confirmation) is marked, the student is emailed the pay link once,
  //     and it is retried at most once a day (3 tries; never when the bank asks to confirm). Access is unchanged:
  //     unpaid = today's unpaid behaviour.
  // Cancel = autorenew 0 (gear icon on lockqz.com -> Account -> Cancel subscription): auto-renew stops and
  // the card is never charged again; the current term's access stays. There is NO way to cancel the current term
  // from LOCKqz -- a student who wants this term's money back goes to their bank.
  const autoRenewOn = () => stripeOn() && String(env.STUDENT_AUTORENEW ?? "1") !== "0";
  const RENEW_LEAD = 7, RENEW_TRIES = 3;
  const termName = t => `${({1:"Spring",2:"Summer",3:"Fall"})[String(t).slice(4)] || ""} ${String(t).slice(0,4)}`.trim();
  const dayAdd = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 86400000).toISOString().slice(0, 10);
  const fmtDay = d => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  const usd = c => "$" + (Number(c) / 100).toLocaleString("en-US", { minimumFractionDigits: Number(c) % 100 ? 2 : 0, maximumFractionDigits: 2 });
  const isSemester = t => /[123]$/.test(String(t));   // every term renews (Fall, Spring AND Summer)
  const renewDayOf = t => dayAdd(termStartOf(t), -PAY_AHEAD_DAYS);          // = the first day ahead() is true for t
  // The Fall/Spring term whose renewal window holds `day`: 7 days before its renewal day .. 14 days after it starts.
  const renewTarget = (day = laToday()) => { let t = prevTerm(payTerm(day));
    for (let i = 0; i < 5; i++, t = nextTerm(t)) if (isSemester(t) && day >= dayAdd(renewDayOf(t), -RENEW_LEAD) && day <= dayAdd(termStartOf(t), 14)) return t;
    return null; };
  // The semester a card paid for `after` renews for next, and about when.
  const nextRenewal = after => { let t = nextTerm(after); if (!isSemester(t)) t = nextTerm(t);
    const d = renewDayOf(t), soonest = dayAdd(laToday(), RENEW_LEAD); return { term: t, day: d < soonest ? soonest : d }; };
  const cardFullCents = () => stripeCents("student", "card", Math.round(STUDENT_FEE * 100));
  const CANCEL_HOW = "lockqz.com → gear icon (top right) → Account → Cancel subscription";
  const cardName = r => `${String(r.brand || "card").replace(/^./, c => c.toUpperCase())} •••• ${r.last4 || "????"}`;
  // Checkout paid with metadata save=1: remember the card (customer + payment method), and email the confirmation
  // the first time a card is saved (or a new card replaces it).
  async function saveCard(code, customer, pi, res) {
    if (!/^cus_[A-Za-z0-9]+$/.test(customer) || !/^pi_[A-Za-z0-9]+$/.test(pi)) return;
    const st = await db.prepare("SELECT email FROM pay_codes_students WHERE code=?").bind(code).first();
    if (!st) return;
    const email = String(st.email).toLowerCase();
    const g = await stripeApi("payment_intents/" + pi + "?expand[]=payment_method");
    const pm = g.ok ? g.d.payment_method : null, id = String((pm && typeof pm === "object" ? pm.id : pm) || "");
    if (!/^pm_[A-Za-z0-9]+$/.test(id) || (pm && pm.type && pm.type !== "card")) return;
    const brand = String(pm?.card?.brand || "card").slice(0, 20), last4 = String(pm?.card?.last4 || "").replace(/\D/g, "").slice(0, 4);
    const prev = await db.prepare("SELECT pm, autorenew FROM card_renew WHERE email=?").bind(email).first();
    const t = now();
    await db.prepare(`INSERT INTO card_renew (email,customer,pm,brand,last4,autorenew,created_at,updated_at) VALUES (?,?,?,?,?,1,?,?)
      ON CONFLICT(email) DO UPDATE SET customer=excluded.customer, pm=excluded.pm, brand=excluded.brand, last4=excluded.last4, autorenew=1, updated_at=excluded.updated_at,
        tries=0, fail_day=NULL, fail_msg=NULL, state=CASE WHEN card_renew.state='failed' THEN 'reminded' ELSE card_renew.state END`).bind(email, customer, id, brand, last4, t, t).run();
    if (prev && prev.pm === id && Number(prev.autorenew) === 1) return;
    // No confirmation email (29 Oct 2026, owner): the pay page already says the card renews each semester and how to cancel.
  }
  // One reminder to pay, by email, to a student whose LOCKqz is installed (school email confirmed) but who
  // has not paid this term PAY_NUDGE_HOURS (default 2) after the install. Once per email, ever (pay_nudge);
  // installs older than 7 days are left alone. Runs from /pay/tick (hourly), a few emails per call.
  async function payNudgeTick() {
    if (!feeOn()) return { sent: 0, why: "fee off" };
    if (!mailOn(env)) return { sent: 0, why: "mail off" };
    const hrs = Number(env.PAY_NUDGE_HOURS ?? 2); if (!(hrs > 0)) return { sent: 0, why: "off" };
    const t = Date.now(), upto = new Date(t - hrs * 3600000).toISOString(), from = new Date(t - 7 * 86400000).toISOString();
    const so = studentOpen("lower(d.student)");   // only from a class LOCKqz is on for (owner, 22 Nov 2026)
    const rows = (await db.prepare(`SELECT DISTINCT lower(d.student) AS email FROM devices d WHERE d.student_verified=1 AND d.student IS NOT NULL
        AND COALESCE(d.revoked,0)=0 AND d.installed_at>=? AND d.installed_at<=? AND lower(d.student) NOT IN (SELECT email FROM pay_nudge)${so.sql} LIMIT 8`).bind(from, upto, ...so.args).all()).results
      .map(r => r.email).filter(e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e || ""));
    if (!rows.length) return { sent: 0 };
    const paid = await paidEmails(rows);
    const end = fmtDay(termEndOf(payTermFor(0, STUDENT_FEE)));
    let sent = 0, skipped = 0;
    for (const email of rows) {
      if (paid.has(email)) { await db.prepare("INSERT OR IGNORE INTO pay_nudge (email,at,sent) VALUES (?,?,0)").bind(email, now()).run(); skipped++; continue; }
      const text = `LOCKqz is installed on your computer. One step left: pay for this semester, or your Brightspace exams that use LOCKqz will not open.\n\n`
        + `Pay now: ${await payLink(email)}\n\n`
        + `${waysLine("student") ? waysLine("student") + ". " : ""}One payment covers all your LOCKqz classes until ${end}.`;
      // Written down first, sent second: one reminder per student, whatever fails afterwards.
      if (Number((await db.prepare("INSERT OR IGNORE INTO pay_nudge (email,at,sent) VALUES (?,?,1)").bind(email, now()).run())?.meta?.changes) !== 1) continue;
      try { await mailOut(email, "One step left: pay for LOCKqz", text, {}, "auto"); }
      catch (e) { await db.prepare("DELETE FROM pay_nudge WHERE email=? AND sent=1").bind(email).run().catch(() => {}); break; }   // mail budget reached: the rest wait for the next hour
      sent++;
    }
    return { sent, skipped };
  }
  async function cardRenewTick() {
    if (!autoRenewOn()) return { why: "off" };
    if (!mailOn(env)) return { why: "mail off" };   // never charge when email is down (confirmation + failure notices)
    const day = laToday(), R = renewTarget(day);
    if (!R) return { why: "not renewal time" };
    const out = { term: R, reminded: 0, charged: 0, failed: 0, paid: 0, retry: 0, sub: 0 };
    const feeC = Math.round(STUDENT_FEE * 100), t = now(), acts = [], credits = [];
    const paidFor = async rows => { const m = new Map(), codes = [...new Set(rows.map(r => r.code).filter(Boolean))];
      for (const part of chunk(codes, 98)) (await db.prepare(`SELECT code, COALESCE(SUM(${CREDIT()}),0) AS s FROM payments WHERE code IN (${placeholders(part.length)}) AND term=? AND ${COUNTS} GROUP BY code`).bind(...part, R).all()).results.forEach(r => m.set(r.code, Number(r.s)));
      return m; };
    // A card is never billed for the next term sooner than RENEW_LEAD days after it last paid (the date the account
    // page shows): a student who pays for this term by card inside the renewal window (from ~23 Nov for Spring) is
    // not charged again the same day, or the same week.
    const lastCard = async rows => { const m = new Map(), codes = [...new Set(rows.map(r => r.code).filter(Boolean))];
      for (const part of chunk(codes, 98)) (await db.prepare(`SELECT code, MAX(received_at) AS at FROM payments WHERE code IN (${placeholders(part.length)}) AND via='stripe-card' AND ${COUNTS} GROUP BY code`).bind(...part).all()).results.forEach(r => m.set(r.code, r.at));
      return m; };
    const notBefore = at => { const d = at ? laDayOf(at) : null; return d ? dayAdd(d, RENEW_LEAD) : ""; };
    const latest = (...days) => days.reduce((a, b) => (b || "") > a ? b : a, "");
    // 1) Arm each saved card for this term's renewal. No reminder email (Anthony 27 Oct -- not required). The
    //    row is just scheduled: state 'reminded' here only means "armed for charge" (the charge step reads it).
    if (day <= dayAdd(termStartOf(R), 7)) {
      const rows = (await db.prepare("SELECT c.email AS email, s.code AS code FROM card_renew c JOIN pay_codes_students s ON s.email=c.email WHERE c.autorenew=1 AND c.pm IS NOT NULL AND (c.rterm IS NULL OR c.rterm<>?) LIMIT 200").bind(R).all()).results;
      const paid = await paidFor(rows), last = await lastCard(rows);
      for (const r of rows) {
        const got = paid.get(r.code) || 0;
        if (FULL(got, STUDENT_FEE)) { acts.push(db.prepare("UPDATE card_renew SET rterm=?, state='paid', updated_at=? WHERE email=?").bind(R, t, r.email)); out.paid++; continue; }
        const amt = stripeCents("student", "card", feeC - Math.round(got * 100)), on = latest(renewDayOf(R), day, notBefore(last.get(r.code)));
        acts.push(db.prepare("UPDATE card_renew SET rterm=?, state='reminded', charge_on=?, amount=?, reminded_at=?, tries=0, fail_day=NULL, fail_msg=NULL, pi=NULL, updated_at=? WHERE email=?").bind(R, on, amt, t, t, r.email));
        out.armed = (out.armed || 0) + 1;
      }
      await runBatches(db, acts.splice(0));
    }
    // 2) Charges that are due (at most once a day after a failure).
    // No charge, and so no renewal email, for a student LOCKqz is not on for (owner, 22 Nov 2026); a card already
    // charged is still written down.
    const so = studentOpen("c.email"), soCharge = so.sql ? ` AND (c.state='charged' OR${so.sql.replace(/^ AND/, "")})` : "";
    const due = (await db.prepare(`SELECT c.email AS email, c.customer AS customer, c.pm AS pm, c.brand AS brand, c.last4 AS last4, c.tries AS tries, c.state AS state, c.pi AS pi, s.code AS code FROM card_renew c JOIN pay_codes_students s ON s.email=c.email WHERE c.autorenew=1 AND c.rterm=? AND c.state IN ('reminded','failed','charged') AND c.charge_on<=? AND (c.fail_day IS NULL OR c.fail_day<?) AND COALESCE(c.tries,0)<? AND c.pm IS NOT NULL AND c.customer IS NOT NULL${soCharge} LIMIT 5`)
      .bind(R, day, day, RENEW_TRIES, ...so.args).all()).results;
    // 5 cards an hour: one call stays inside Workers Free's 50 subrequests / database calls. Each card goes
    // 'reminded' -> 'charged' (Stripe took the money; the one "renewed" email) -> 'paid' (the payment is written,
    // at the end of the call). A call that stops in between leaves 'charged': the next hour asks Stripe again with
    // the same idempotency key (no second charge, no second email) and writes the payment.
    const paid2 = await paidFor(due), last2 = await lastCard(due);
    try { for (const r of due) {
      const got = paid2.get(r.code) || 0;
      if (FULL(got, STUDENT_FEE)) { acts.push(db.prepare("UPDATE card_renew SET state='paid', updated_at=? WHERE email=?").bind(t, r.email)); out.paid++; continue; }
      // Paid by card in the last RENEW_LEAD days (a card armed before that payment): the charge moves to that day.
      const nb = notBefore(last2.get(r.code));
      if (nb > day) { acts.push(db.prepare("UPDATE card_renew SET charge_on=?, updated_at=? WHERE email=?").bind(nb, t, r.email)); out.later = (out.later || 0) + 1; continue; }
      const amt = stripeCents("student", "card", feeC - Math.round(got * 100)), tries = Number(r.tries) || 0;
      const f = new URLSearchParams({ amount: String(amt), currency: "usd", customer: r.customer, payment_method: r.pm, off_session: "true", confirm: "true",
        description: "LOCKqz " + r.code + " renewal", "metadata[code]": r.code, "metadata[kind]": "student", "metadata[term]": R, "metadata[renew]": "1" });
      let res; out.sub++;
      // A card already 'charged' is never charged again: its payment is read back from Stripe by its id.
      if (r.state === "charged" && r.pi) {
        try { res = await stripeApi("payment_intents/" + encodeURIComponent(r.pi)); } catch { res = { ok: false, d: {} }; }
        if (!(res.ok && res.d && res.d.status === "succeeded")) { out.retry++; continue; }
      } else if (r.state === "charged") { out.retry++; continue; }
      else try { res = await stripeApi("payment_intents", f, { "Idempotency-Key": `lqz-renew:${r.email}:${R}:${tries}:${amt}` }); } catch { res = { ok: false, d: {} }; }
      const d = res.d || {}, err = d.error || null, pi = String(d.id || err?.payment_intent?.id || "").slice(0, 80) || null;
      if (res.ok && d.status === "succeeded") {
        credits.push({ txn: "stripe:" + d.id, amount: Number(d.amount_received || d.amount) / 100, note: r.code, via: "stripe-card", payer: r.email, want_term: R });
        // Of several ticks at the same moment only the one that marks the row 'charged' sends the email.
        const first = Number((await db.prepare("UPDATE card_renew SET state='charged', pi=?, updated_at=? WHERE email=? AND state IN ('reminded','failed')").bind(pi, t, r.email).run())?.meta?.changes) === 1; out.charged++;
        acts.push(db.prepare("UPDATE card_renew SET state='paid', updated_at=? WHERE email=? AND state='charged'").bind(t, r.email));
        // After the card is billed for the new semester: one "you're resubscribed" email (29 Oct 2026, owner).
        if (first) try { await mailOut(r.email, `LOCKqz renewed for ${termName(R)}`, `You're resubscribed to LOCKqz for ${termName(R)}.\n\nYour card (${cardName(r)}) was charged ${usd(Number(d.amount_received || d.amount))}. Access until ${fmtDay(termEndOf(R))}.\n\nCancel anytime: ${CANCEL_HOW}.`, {}, "essential"); out.sub++; } catch {}
        continue;
      }
      if (res.ok && d.status === "processing") { acts.push(db.prepare("UPDATE card_renew SET state='pending', pi=?, updated_at=? WHERE email=?").bind(pi, t, r.email)); continue; }
      const definite = (err && (err.type === "card_error" || err.type === "invalid_request_error")) || (res.ok && /^requires_/.test(String(d.status || "")));
      if (!definite) { out.retry++; continue; }   // Stripe/network trouble: same key next hour (Stripe answers a repeat with the first result)
      const auth = err?.code === "authentication_required" || err?.decline_code === "authentication_required" || d.status === "requires_action";
      const n = auth ? RENEW_TRIES : tries + 1, why = auth ? "your bank wants you to confirm this payment" : String(err?.message || "the card was declined").slice(0, 160);
      acts.push(db.prepare("UPDATE card_renew SET state='failed', tries=?, fail_day=?, fail_msg=?, pi=?, updated_at=? WHERE email=?").bind(n, day, why, pi, t, r.email));
      out.failed++;
      if (tries === 0) {
        const text = `LOCKqz could not renew for ${termName(R)}: ${why}.\nYour card (${cardName(r)}) was not charged.\n\n`
          + `Pay here to keep LOCKqz working next semester:\n${await payLink(r.email)}\n\n`
          + (n < RENEW_TRIES ? "LOCKqz tries the card once more tomorrow. If you pay first, it does not.\n" : "")
          + `Cancel auto-renew: ${CANCEL_HOW}.`;
        try { out.sub++; await mailOut(r.email, "LOCKqz renewal did not go through", text, {}, "essential"); } catch {}
      }
    } } finally {
      // Always: the payments first, then the rows' new states (a card is 'paid' only once its payment is written).
      if (credits.length) await applyPayments(credits);
      await runBatches(db, acts);
    }
    return out;
  }
  async function settle(code, term) {
    if (!code) return { matched:null };
    // By FORMAT, not prefix: student codes are "LQS"+5 (8 chars), professor codes "LQ"+5 (7 chars) --
    // an older professor code can itself start with "LQS" (e.g. LQSABCD).
    if (/^LQS[A-Z0-9]{5}$/.test(code)) {
      const st = await db.prepare("SELECT email FROM pay_codes_students WHERE code=?").bind(code).first();
      if (!st) return { matched:null };
      const sum = await paidSum(code, term);
      return { matched:"student", email: st.email, paid: FULL(sum, STUDENT_FEE), total: sum };
    }
    const pc = await db.prepare("SELECT teacher_id FROM pay_codes WHERE code=?").bind(code).first();
    if (!pc) return { matched:null };
    const sum = await paidSum(code, term), done = FULL(sum, PRICE);
    if (done) await db.prepare("UPDATE teachers SET active_until=? WHERE id=? AND (active_until IS NULL OR active_until<?)").bind(termEndOf(term), pc.teacher_id, termEndOf(term)).run();
    return { matched:"professor", paid: done, total: sum };
  }
  // A payment was voided (refund, dispute, failed bank payment, admin): a professor whose paid total
  // drops below the price loses the activation that payments gave (an admin's own Activate date is kept).
  async function unsettle(code) {
    if (!code || /^LQS[A-Z0-9]{5}$/.test(code)) return;   // students: computed on read, nothing to undo
    const pc = await db.prepare("SELECT c.teacher_id AS id, t.active_until AS until FROM pay_codes c JOIN teachers t ON t.id=c.teacher_id WHERE c.code=?").bind(code).first();
    if (!pc) return;
    const [cur, nxt] = curTerms();
    if (![termEndOf(cur), termEndOf(nxt)].includes(pc.until)) return;
    const want = FULL(await paidSum(code, nxt), PRICE) ? termEndOf(nxt) : FULL(await paidSum(code, cur), PRICE) ? termEndOf(cur) : null;
    if (want !== pc.until) await db.prepare("UPDATE teachers SET active_until=? WHERE id=?").bind(want, pc.id).run();
  }
  // Must be listed as Instructor on a TRUSTED roster for the course, by BOTH email and the caller's own
  // Brightspace user id (bound from a trusted roster at sync) -- so holding someone else's email is not
  // enough. Answers are cached per request (one query for many courses; D1 Free = 50 queries/request).
  const tiCache = new Map();
  async function trustedOus(list) {
    const ous = [...new Set(list.map(String))].filter(o => /^\d+$/.test(o)), out = new Set();
    if (!me || !EMAIL) return out;
    if (me.admin) { ous.forEach(o => out.add(o)); return out; }
    if (!me.bs_user_id) return out;
    for (const part of chunk(ous.filter(o => !tiCache.has(o)), 90)) {
      const hit = new Set((await db.prepare(`SELECT DISTINCT r.ou AS ou FROM roster r WHERE r.ou IN (${placeholders(part.length)}) AND r.email=? AND r.user_id=? AND ${INSTR_SQL} AND ${TRUSTED_TC}`)
        .bind(...part, EMAIL, String(me.bs_user_id)).all()).results.map(x => String(x.ou)));
      part.forEach(o => tiCache.set(o, hit.has(o)));
    }
    ous.forEach(o => { if (tiCache.get(o)) out.add(o); });
    return out;
  }
  const trustedInstructor = async ou => (await trustedOus([ou])).has(String(ou));
  // SQL: the courses the caller instructs (same rule as trustedOus), as a subquery with fixed params.
  const myOusSql = () => me.admin ? { sql: "SELECT ou FROM teacher_courses", args: [] }
    : { sql: `SELECT r.ou FROM roster r WHERE r.email=? AND r.user_id=? AND ${INSTR_SQL} AND ${TRUSTED_TC}`, args: [EMAIL, String(me.bs_user_id || "\u0000")] };
  // Load a quiz by (ou,qi) and confirm the caller instructs THAT course. Prevents acting on another
  // course's quiz by passing your own ou with a foreign qi.
  async function ownedQuiz(ou, qi) {
    if (!/^\d+$/.test(String(ou)) || !/^\d+$/.test(String(qi))) return { bad: true };
    if (!(me.admin || await trustedInstructor(ou))) return { forbidden: true };
    const row = await db.prepare("SELECT quiz_id,password,gated,sa_keep,bs_code,ou,teacher_id FROM quizzes WHERE ou=? AND qi=?").bind(String(ou), String(qi)).first();
    return { row };
  }
  // bs_quizzes.orig = JSON {pw?: string|null, hidden?: bool}: what the professor had set in Brightspace
  // before LOCKqz first changed the quiz. Saved once; cleared when the quiz is released.
  const withOrig = row => { let o = {}; try { o = JSON.parse(row.orig || "{}") || {}; } catch {}
    const { orig, ...r } = row;
    return { ...r, orig_password: "pw" in o ? o.pw : null, orig_password_saved: "pw" in o, orig_hidden: "hidden" in o ? !!o.hidden : null, orig_hidden_saved: "hidden" in o }; };
  // "Ready" for an exam = what /password would admit, time and gate aside (27 Oct: no status shown may be
  // false): a LOCKqz device for the email that is not revoked, was seen in the last 30 days and (email codes
  // or the fee on) has a CONFIRMED email -- plus this term's fee paid (paidEmails, the gate's own rule).
  const READY_DAYS = 30;
  async function liveDevices(ems) {
    if (!ems.length) return [];
    const since = new Date(Date.now() - READY_DAYS * 864e5).toISOString();
    return (await db.prepare("SELECT d.device_id, d.student AS who, d.platform, d.version, d.last_seen FROM json_each(?) j JOIN devices d ON d.student=j.value WHERE (d.student_verified=1 OR ?=0) AND COALESCE(d.revoked,0)=0 AND COALESCE(d.last_seen,d.installed_at)>?")
      .bind(JSON.stringify(ems), (codesOn || feeOn()) ? 1 : 0, since).all()).results;
  }
  // A class's students' emails (Learners and TAs, never instructors, never the admin). kind "missing": only
  // those NOT ready (see liveDevices). Same rule as /bs's ready flag. kind "split" -> { all, missing, unpaid }
  // (unpaid: installed and confirmed, fee not paid -- a subset of missing).
  let adminEmails = null;
  async function classRecipients(ou, kind) {
    const snaps = await rosterSnaps([ou]);
    const rows = snaps.get(String(ou)) || (await db.prepare("SELECT ou,user_id,name,email,username,role FROM roster WHERE ou=?").bind(String(ou)).all()).results;
    const admins = adminEmails || (adminEmails = new Set(((await db.prepare("SELECT lower(email) AS e FROM teachers WHERE role='admin'").all()).results).map(x => x.e)));   // read once per request
    let ems = [...new Set(rows.filter(r => takesQuizzes(r.role) && r.email && EMAIL_OK(String(r.email).toLowerCase())).map(r => String(r.email).toLowerCase()))].filter(e => !admins.has(e));
    if ((kind === "missing" || kind === "split") && ems.length) {
      const have = new Set((await liveDevices(ems)).map(x => String(x.who).toLowerCase()));
      const paid = have.size ? await paidEmails([...have]) : new Set();
      const missing = ems.filter(e => !(have.has(e) && paid.has(e)));
      if (kind === "split") return { all: ems, missing, unpaid: missing.filter(e => have.has(e)) };
      ems = missing;
    }
    if (kind === "split") return { all: ems, missing: [], unpaid: [] };
    return ems;
  }
  async function classOff(ous) {
    const out = new Set();
    for (const part of chunk(ous.map(String).filter(o => /^\d+$/.test(o)), 98))
      (await db.prepare(`SELECT ou FROM course_off WHERE ou IN (${placeholders(part.length)})`).bind(...part).all()).results.forEach(r => out.add(String(r.ou)));
    return out;
  }
  async function bsState(ous) {
    ous = ous.map(String).filter(o => /^\d+$/.test(o));
    if (!ous.length) return { protect: [], clear: [] };
    const ph = ous.map(()=>"?").join(",");
    // Each row carries the professor's own settings saved before LOCKqz changed them (C3). The few
    // bs_quizzes rows that hold saved settings come through the partial index idx_bsq_orig and are
    // matched here (a LEFT JOIN read 2 bs_quizzes index rows per quiz).
    const og = new Map((await db.prepare(`SELECT ou,qi,orig FROM bs_quizzes WHERE ou IN (${ph}) AND orig IS NOT NULL`).bind(...ous).all()).results.map(b => [String(b.ou) + "\u0000" + String(b.qi), b.orig]));
    const ogOf = r => og.get(String(r.ou) + "\u0000" + String(r.qi)) ?? null;
    const protect = (await db.prepare(`SELECT q.ou,q.qi,q.password,q.title,q.gated FROM quizzes q WHERE q.ou IN (${ph}) AND q.qi IS NOT NULL`).bind(...ous).all()).results.map(r => withOrig({ ...r, orig: ogOf(r) }));
    // Brightspace's submission email for each protected quiz goes to LOCKqz too (sync.js adds this address to the
    // quiz's Notification Email, beside the professor's own, and takes only it away when the quiz is released): only
    // for an exam that is not over, in a class LOCKqz is on for. A class turned off, or a past exam, is left as it is.
    if (mailinOn() && protect.length) {
      const live = new Set((await db.prepare(`SELECT q.ou AS ou, q.qi AS qi FROM quizzes q LEFT JOIN bs_quizzes b ON b.ou=q.ou AND b.qi=q.qi
          WHERE q.ou IN (${ph}) AND q.qi IS NOT NULL AND NOT EXISTS (SELECT 1 FROM course_off co WHERE co.ou=q.ou)
            AND (b.end_date IS NULL OR b.end_date='' OR b.end_date>?)`).bind(...ous, now()).all()).results.map(r => String(r.ou) + "-" + String(r.qi)));
      for (const r of protect) if (live.has(String(r.ou) + "-" + String(r.qi))) r.mail = await quizMail(String(r.ou), String(r.qi));
    }
    const clear = (await db.prepare(`SELECT c.ou,c.qi,c.password FROM pending_clear c WHERE c.ou IN (${ph})`).bind(...ous).all()).results.map(r => withOrig({ ...r, orig: ogOf(r) }));
    return { protect, clear };
  }

  // Email a fresh 6-digit code (H5 limits: per computer 5/h 15/day, per RECIPIENT 5/h 10/day across computers and
  // the download page, per address 1,000/h, global MAIL_DAILY_MAX with half kept for synced class lists) -> null when sent,
  // else the error response. dev = the computer (app email setup) or "web:<email>" (download-page sign-in).
  async function issueEmailCode(dev, email, web = false) {
    const since = ms => new Date(Date.now() - ms).toISOString(), hr = since(3600000);
    // The limits are read, then this code takes its place (its code_sent row) and they are read again counting only the
    // places taken before it, so requests at the same moment cannot pass them together. A code refused then, or not
    // sent, gives its place back.
    const counts = async upTo => db.prepare("SELECT COALESCE(SUM(ts>=? AND device_id=?),0) AS dh, COALESCE(SUM(device_id=?),0) AS dd, COALESCE(SUM(ts>=? AND student=?),0) AS eh, COALESCE(SUM(student=?),0) AS ed, COALESCE(SUM(ts>=? AND detail=?),0) AS ih, COUNT(*) AS total FROM events WHERE event='code_sent' AND " + RL_EV + " AND ts>=?" + (upTo ? " AND id<=?" : ""))
      .bind(hr, dev, dev, hr, email, email, hr, "ip:" + clientIp, since(86400000), ...(upTo ? [upTo] : [])).first();
    const over = (c, own) => Number(c.dh) - own >= 5 || Number(c.dd) - own >= 15 || Number(c.eh) - own >= 5 || Number(c.ed) - own >= 10 || Number(c.ih) - own >= IP_CODES;
    if (over(await counts(0), 0)) return json({ error: "too_many_codes", retry_minutes: 60, message: TOO_MANY_CODES }, 429);
    const mine = Number((await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?) RETURNING id").bind(dev, email, null, "code_sent", "ip:" + clientIp, now()).first())?.id) || 0;
    const giveBack = () => db.prepare("DELETE FROM events WHERE id=? AND event='code_sent'").bind(mine).run().catch(() => {});
    if (over(await counts(mine), 1)) { await giveBack(); return json({ error: "too_many_codes", retry_minutes: 60, message: TOO_MANY_CODES }, 429); }
    // The one Gmail budget: codes are essential (room is always kept for them); an email on no synced class
    // list may use only the first half, so a flood of strangers cannot starve real students.
    // With SES on, its budget applies (and Gmail stays the fallback); otherwise the Gmail budget.
    // Resend with RESEND_CODES = "1": its budget applies; Gmail is the fallback unless GMAIL_BACKUP = "0".
    // From lockqz.com with RESEND_CODES = "1": Resend's and SMTP2GO's budgets together (SMTP2GO also within its month).
    const ses = sesOn(env), rsd = !ses && resendCodes(env) && resendTo(env, email), gOk = gmailOn(env) && (!rsd || gmailBackup(env));
    const rOn = rsd && resendOn(env), sOn = rsd && smtp2goOn(env), mOn = rsd && mailjetOn(env);
    const mUsed = mOn ? await mjUsedDay() : 0, mMonthOk = mOn && (await mjUsedMonth()) + 1 <= mjMonthMax(env), mFree = mOn && mMonthOk && mUsed + 1 <= mjDayMax(env);
    const rUsed = rOn ? await resendUsed() : 0, sUsed = sOn ? await s2gUsedDay() : 0, sMonthOk = sOn && (await s2gUsedMonth()) + 1 <= s2gMonthMax(env);
    const rFree = rOn && rUsed + 1 <= resendMax(env), sFree = sOn && sMonthOk && sUsed + 1 <= s2gDayMax(env);
    const cap = ses ? sesMax(env) : rsd ? (rOn ? resendMax(env) : 0) + (sOn && sMonthOk ? s2gDayMax(env) : 0) + (mOn && mMonthOk ? mjDayMax(env) : 0) : MAIL_HARD_MAX;
    const used = ses ? await sesUsed() : rsd ? rUsed + (sOn && sMonthOk ? sUsed : 0) + (mOn && mMonthOk ? mUsed : 0) : await mailUsed(), half = Math.floor(cap / 2);
    if ((used + 1 > cap && !((ses || rsd) && gOk && (await mailUsed()) + 1 <= MAIL_HARD_MAX)) || (used >= half && !(await db.prepare("SELECT name FROM roster WHERE email=? AND name IS NOT NULL LIMIT 1").bind(email).first()))) { await giveBack(); return json({ error: "mail_busy" }, 503); }
    const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
    let sent = false;
    if (ses && used + 1 <= cap) { const cm = codeMail(env, email, code, web);
      try { await sesSend(env, email, cm.subject, cm.text, { html: cm.html }); sent = true; try { await sesCount(1); } catch {} } catch (e) { await sesFail(e); } }
    if (!sent && rFree) { const cm = codeMail(env, email, code, web);
      try { await resendSend(env, email, cm.subject, cm.text, { html: cm.html }); sent = true; await clockMark("mail_ok"); try { await resendCount(1); } catch {} } catch (e) { await resendFail(e); } }
    if (!sent && sFree) { const cm = codeMail(env, email, code, web);
      try { await smtp2goSend(env, email, cm.subject, cm.text, { html: cm.html }); sent = true; await clockMark("mail_ok"); try { await s2gCount(1); } catch {} } catch (e) { await s2gFail(e); } }
    if (!sent && mFree) { const cm = codeMail(env, email, code, web);
      try { await mailjetSend(env, email, cm.subject, cm.text, { html: cm.html }); sent = true; await clockMark("mail_ok"); try { await mjCount(1); } catch {} } catch (e) { await mjFail(e); } }
    try { if (!sent) { if (!gOk) throw new Error("no mail channel"); await sendCode(env, email, code, web); await clockMark("mail_ok"); try { await mailCount(1); } catch {} } }
    catch (e) { await giveBack(); await clockMark("mail_fail");   // the admin's home shows it until a send works again
      await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind(dev, email, null, "code_send_failed", String(e).slice(0, 200), now()).run(); return json({ error: "send_failed" }, 502); }
    await db.prepare("INSERT OR REPLACE INTO email_codes (device_id,email,code_hash,expires,tries,created_at) VALUES (?,?,?,?,0,?)")
      .bind(dev, email, await sha256hex(enc.encode(dev + ":" + code)), Date.now() + CODE_MS, now()).run();   // its code_sent row is in already
    return null;
  }
  // ---- Student account (gear icon on the download page): signed in with an emailed code; the token is
  // b64url(email).expiry.HMAC (30 days, stateless). Only the signed-in owner of the email sees its payment status.
  const acctSecret = () => String(env.ROT_SECRET || env.TEACHER_KEY || "");
  const ACCT_DAYS = 30;
  const b64u = x => btoa(x).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const acctSig = async (em, exp) => (await hmacHex(acctSecret(), "lqz-acct:" + em + ":" + exp)).slice(0, 40);
  const acctToken = async em => { const exp = unixNow() + ACCT_DAYS * 86400; return `${b64u(em)}.${exp}.${await acctSig(em, exp)}`; };
  async function acctEmail(tok) {
    const m = String(tok || "").match(/^([A-Za-z0-9_-]{4,400})\.(\d{9,11})\.([0-9a-f]{40})$/);
    if (!m || !acctSecret()) return null;
    let em = null; try { em = atob(m[1].replace(/-/g, "+").replace(/_/g, "/")); } catch { return null; }
    const exp = Number(m[2]);
    if (!EMAIL_OK(em) || exp < unixNow() || exp > unixNow() + ACCT_DAYS * 86400 + 60) return null;
    return sameHex(m[3], await acctSig(em, m[2])) ? em : null;
  }
  const VIA_NAME = { "stripe-card": "Card", "stripe-bank": "Bank account", venmo: "Venmo", zelle: "Zelle", bank: "Bank transfer", po: "Purchase order" };

  try {
    // The Sync bookmark's key authorizes ONLY the Brightspace-connector endpoints (it is exposed in the
    // bookmarklet URL inside the Brightspace page). Everything else needs the real session token.
    if (viaSyncKey && !SYNC_OK.has(p)) return json({ error: "this action needs your LOCKqz login, not the Sync bookmark" }, 403);
    // ---- device endpoints (signed by the device key; see verifyDevice) ----
    if (p === "/blocklist") return json({ domains: AI_DOMAINS, keep: KEEP_APPS });
    // C7: what this host runs (deploy.sh compares lockqz.pages.dev and lockdownqz.pages.dev). No auth.
    // Microsoft Store: the download page sends Windows students to the Store (no SmartScreen warning, no
    // PowerShell) only when the Store listing is live AND carries the current LOCKqz release, because Store
    // installs update only from Store packages. Otherwise the page keeps the command + installer (always current).
    // Microsoft is asked at most every 6 h (30 min while the Store copy is not current), cached at the edge.
    if (p === "/store") {
      const sid = /^[0-9A-Z]{12}$/.test(String(env.STORE_ID || "")) ? String(env.STORE_ID) : "9P7D1114N2LJ";
      const ck = new Request("https://lockqz.pages.dev/__store2/" + sid);
      const cur = String(env.STORE_CURRENT_TEST ?? buildInfo().version);   // tests may pin the release version
      const vparts = v => String(v || "").split(".").slice(0, 3).map(n => parseInt(n, 10) || 0);
      const atLeast = (a, b) => { const x = vparts(a), y = vparts(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return true; };
      let st = null;   // { live, version }
      try { const c = typeof caches !== "undefined" && caches.default ? await caches.default.match(ck) : null; if (c) st = await c.json(); } catch {}
      if (env.STORE_LIVE_TEST != null) st = { live: String(env.STORE_LIVE_TEST) === "1", version: env.STORE_VERSION_TEST ?? null };   // tests only (no network)
      if (!st) {
        st = { live: false, version: null };
        try {
          const r = await fetch("https://displaycatalog.mp.microsoft.com/v7.0/products?bigIds=" + sid + "&market=US&languages=en-us");
          if (r.status === 200) {
            const m = [...(await r.text()).matchAll(/_(\d+\.\d+\.\d+)(?:\.\d+)?_[A-Za-z0-9]+__/g)].map(x => x[1]);
            st.live = m.length > 0;
            st.version = m.sort((x, y) => atLeast(x, y) ? -1 : 1)[0] || null;
          }
        } catch {}
        const fresh = st.live && st.version && (cur === "dev" || atLeast(st.version, cur));
        try { if (typeof caches !== "undefined" && caches.default) await caches.default.put(ck, new Response(JSON.stringify(st), { headers: { "Content-Type": "application/json", "Cache-Control": "max-age=" + (fresh ? 21600 : 1800) } })); } catch {}
      }
      const ok = !!(st.live && st.version && (cur === "dev" || atLeast(st.version, cur)));
      return json({ id: ok ? sid : null, store_version: st.version || null, current: cur });
    }
    // Outside watch (GitHub "Server watch", every 15 minutes): does the database answer and take a write, is LOCKqz's
    // clock (the Gmail script: payments, exam emails, renewals) still calling, did the last email go out, is a
    // payment waiting for the admin. Only yes / no leaves here. Two reads and one write per call.
    if (p === "/watch" && request.method === "GET") {
      const out = { ok: false, db: false, write: false, clock: false, mail: true, pay: true };
      try {
        const c = Object.fromEntries(((await db.prepare("SELECT qi, at FROM sync_nudges WHERE ou='clock'").all()).results || []).map(r => [r.qi, r.at]));
        out.db = true;
        const age = k => c[k] ? Date.now() - Date.parse(c[k]) : Infinity;
        out.clock = age("cron") < Math.max(15, Number(env.WATCH_CLOCK_MIN || 45)) * 60000;
        // The last email failed and none has gone out since (20 minutes of room for a retry; forgotten after 3 days).
        out.mail = !(c.mail_fail && (!c.mail_ok || c.mail_fail > c.mail_ok) && age("mail_fail") > 20 * 60000 && age("mail_fail") < 3 * 86400000);
      } catch {}
      try { await db.prepare("INSERT OR REPLACE INTO sync_nudges (ou,qi,at) VALUES ('clock','watch',?)").bind(now()).run(); out.write = true; } catch {}
      // A payment alert of the last 3 weeks that looks like LOCKqz's and that LOCKqz could not credit by itself, so
      // someone who paid is still waiting: it carries a memo code but needs the admin's review, or it is exactly
      // a LOCKqz price with no memo that matched. It is in Admin -> Payments (Assign or Void clears it).
      try {
        const prices = [...new Set(["student", "professor"].flatMap(k => ["zelle", "bank", "venmo"].map(w => Number(totalOf(k, w)))).filter(x => x > 0))], ph = placeholders(prices.length);
        out.pay = !Number((await db.prepare(`SELECT COUNT(*) AS n FROM payments WHERE received_at > ? AND ((matched='review' AND (code IS NOT NULL OR amount IN (${ph}))) OR (code IS NULL AND matched IS NULL AND amount IN (${ph})))`)
          .bind(new Date(Date.now() - 21 * 86400000).toISOString(), ...prices, ...prices).first())?.n || 0);
      } catch { out.pay = true; }
      out.ok = out.db && out.write && out.clock && out.mail && out.pay;
      try { await mailinRun(); } catch {}   // a submission email a blip left unread (every 5 minutes)
      return new Response(JSON.stringify(out), { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...CORS } });
    }
    // Brightspace's submission email, handed over by LOCKqz's Email Worker (app/mailin): kept only when it went to a real
    // quiz address (its tok), then read at once. Open: the address itself is the proof, and nothing is kept otherwise.
    if (p === "/mailin" && request.method === "POST") {
      if (!mailinOn()) return json({ ok: false, off: true });
      const m = /^(?:lqz-|[^+@\s]+\+)(\d{1,12})-(\d{1,12})-([0-9a-f]{12})@/i.exec(String(body.to || "").trim());
      if (!m || !sameHex(m[3].toLowerCase(), await mailTok(m[1], m[2]))) return json({ error: "not a quiz address" }, 404);
      // When Brightspace wrote it: its Date line (whole seconds, so the end of that second), never later than its arrival.
      // An email that reaches LOCKqz late (Brightspace's mail queue, or its server trying again after LOCKqz did not
      // answer) still counts for the attempt it is about, never for an attempt the student began after it. No Date
      // line it can read: the time it arrived.
      const got = Date.now(), dms = Date.parse(String(body.date || "").slice(0, 100));
      const at = new Date(Number.isFinite(dms) && dms > 0 ? Math.min(got, dms + 999) : got).toISOString();
      const r = await db.prepare("INSERT INTO mailin (ou,qi,at,sender,subject,body,state) VALUES (?,?,?,?,?,?,'new')").bind(m[1], m[2], at,
        str(body.from, 200), str(body.subject, 300), String(body.text || "").slice(0, 8000)).run();
      const n = await mailinRun({ id: r.meta.last_row_id });
      return json({ ok: true, found: n > 0 });
    }
    // An email to support@lockqz.com or the catch-all that the mailbox turned away for a while (Gmail slows down mail
    // Cloudflare forwards to it), handed over by LOCKqz's Email Worker (app/mailin) with its key (MAILIN_KEY): LOCKqz
    // sends it on to the same mailbox itself - from that Gmail account to itself when it is LOCKqz's Gmail sender,
    // otherwise through LOCKqz's mail - with Reply-To its sender. Its words only (attachments are named); at most
    // MAILFWD_DAY_MAX (40) a day (counted with the other mail, mail_sent '_all'). Kept: that one went on (to which
    // address, and why), never its sender or words.
    if (p === "/mailfwd" && request.method === "POST") {
      const key = String(env.MAILIN_KEY || "");
      if (key.length < 32 || !sameHex(String(request.headers.get("X-LQZ-Key") || ""), key)) return json({ error: "forbidden" }, 403);
      // The day's count: the earlier hours are read, then this hour's row goes up by one in a single statement only
      // while there is room, so emails that arrive at the same moment cannot pass the limit together (a refusal
      // writes nothing). A send that fails gives its place back.
      const FMAX = Number(env.MAILFWD_DAY_MAX || 40), fk = hourKey();
      const before = Number((await db.prepare("SELECT COALESCE(SUM(n),0) AS n FROM mail_sent WHERE ou='_all' AND kind='fwd' AND day>=? AND day<>?").bind(hourKey(Date.now() - 24 * 3600000), fk).first())?.n || 0);
      if (!(before < FMAX && await db.prepare("INSERT INTO mail_sent (ou,kind,day,n,at) VALUES ('_all','fwd',?,1,?) ON CONFLICT(ou,kind,day) DO UPDATE SET n=n+1, at=excluded.at WHERE n<? RETURNING n").bind(fk, now(), FMAX - before).first()))
        return json({ error: "too many today" }, 429);
      const giveBack = () => db.prepare("UPDATE mail_sent SET n=n-1 WHERE ou='_all' AND kind='fwd' AND day=? AND n>0").bind(fk).run().catch(() => {});
      const line = (v, n) => String(v == null ? "" : v).replace(/[\r\n\t]+/g, " ").trim().slice(0, n);
      const to = String(env.SUPPORT_EMAIL || "lockqz.app@gmail.com"), from = line(body.from, 200), rcpt = line(body.to, 200);
      const subject = "Fwd: " + (line(body.subject, 200) || "(no subject)");
      const files = (Array.isArray(body.files) ? body.files : []).map(f => line(f, 120)).filter(Boolean).slice(0, 20);
      // Who wrote it and where an answer goes: its From and Reply-To lines (the envelope's sender, from, can be a bounce
      // address), else the envelope's sender.
      const ADDR = /^[^@\s<>"(),;:]+@[^@\s<>"(),;:]+\.[^@\s<>"(),;:]+$/;
      const addrOf = v => { const t = line(v, 300), m = /<([^<>]*)>/.exec(t), a = (m ? m[1] : t).trim(); return ADDR.test(a) ? a : null; };
      const author = line(body.author, 300);
      const text = `LOCKqz sent this email on itself: the mailbox turned the direct forward away for a while.\n\nFrom: ${author || from || "(unknown)"}\nTo: ${rcpt || "(unknown)"}` +
        (line(body.date, 100) ? `\nDate: ${line(body.date, 100)}` : "") + (files.length ? `\nAttachments (not included): ${files.join(", ")}` : "") +
        `\n\n${String(body.text || "").slice(0, 20000) || "(no text)"}`;
      const replyTo = addrOf(body.reply) || addrOf(author) || addrOf(from);
      try {
        if (gmailOn(env) && String(env.MAIL_USER || "").toLowerCase() === to.toLowerCase() && await mailRoom(1, "essential")) {
          await sendMail({ MAIL_SINK: env.MAIL_SINK, MAIL_OPEN: env.MAIL_OPEN, MAIL_HOST: env.MAIL_HOST, MAIL_PORT: env.MAIL_PORT, MAIL_USER: env.MAIL_USER, MAIL_APP_PASSWORD: env.MAIL_APP_PASSWORD },
            to, subject, text, { replyTo, html: autoHtml(text, { sign: false }) });
          try { await mailCount(1); } catch {}
        } else await mailOut(to, subject, text, { replyTo, inbox: true }, "essential");
      } catch { await giveBack(); return json({ error: "send_failed" }, 502); }
      await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES ('mail',NULL,NULL,'mail_fwd',?,?)").bind((rcpt + " | " + line(body.why, 250)).slice(0, 300), now()).run().catch(() => {});
      return json({ ok: true });
    }
    if (p === "/version") return json({ ...buildInfo(), codes_on: codesOn, strict, fee_on: feeOn(), stripe: stripeOn(), google: env.GOOGLE_CLIENT_ID || null, google_hd: env.GOOGLE_CLIENT_ID ? String(env.GOOGLE_HD ?? "usc.edu") : null });

    // One-time device registration (trust on first use). A device id can never be re-keyed, so a
    // registered student's device cannot be taken over by registering the same id again.
    if (p === "/register" && request.method === "POST") {
      const id = String(body.device_id || "").trim(), key = String(body.key || "").trim().toLowerCase();
      if (!/^[A-Za-z0-9._-]{6,80}$/.test(id) || id === "unknown") return json({ error: "bad device id" }, 400);
      if (!/^[0-9a-f]{64}$/.test(key)) return json({ error: "bad key" }, 400);
      if (!(await ipRoom("reg", IP_REG))) return json({ error: "too many registrations" }, 429);
      await db.prepare("INSERT INTO devices (device_id,student,platform,version,installed_at,last_seen,device_key,registered_at,reg_ip) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(device_id) DO UPDATE SET device_key=excluded.device_key, registered_at=excluded.registered_at, reg_ip=excluded.reg_ip, platform=COALESCE(excluded.platform,devices.platform), version=COALESCE(excluded.version,devices.version), last_seen=excluded.last_seen WHERE devices.device_key IS NULL")
        .bind(id, lowMail(str(body.student)), str(body.platform, 60), str(body.version, 60), now(), now(), key, now(), request.headers.get("CF-Connecting-IP") || null).run();
      const d = await db.prepare("SELECT device_key, revoked FROM devices WHERE device_id=?").bind(id).first();
      if (d && d.revoked) return json({ error: "device revoked" }, 403);
      return d && sameHex(d.device_key, key) ? json({ ok: true, registered: true }) : json({ error: "device already registered" }, 409);
    }

    // Student email setup (asked ONCE per computer). Signed by the device key, so nobody can bind an
    // email to someone else's computer. ops: status | check (roster name) | send (email a code) | code.
    if (p === "/verify" && request.method === "POST") {
      const v = await verifyDevice(request, raw, db);
      if (!v.ok) return denied(v);
      const dev = v.id, op = String(body.op || ""), email = String(body.email || "").trim().toLowerCase();
      const d = v.dev;
      // Proof of a confirmed email, kept by the app on the computer (survives uninstall/reinstall), so a
      // student types their email + code ONCE EVER: a new install hands it back (op "token") instead.
      const vSecret = env.ROT_SECRET || env.TEACHER_KEY;
      const vtokenFor = async em => vSecret ? (await hmacHex(String(vSecret), "lqz-verified:" + em)).slice(0, 40) : null;
      if (op === "status") {
        const ver = Number(d?.student_verified) === 1 && !!d?.student;
        // paid: this term's fee (the agent's one-time "LOCKqz is ready" notice waits for verified + paid).
        // pay_url: the student's own pay page while this term's fee is unpaid - the app opens it right after setup.
        const paidNow = ver ? await studentPaidNow(String(d.student).toLowerCase()) : !feeOn();
        return json({ student: d?.student || null, verified: ver, codes: codesOn, paid: paidNow, ...(ver && !paidNow ? { pay_url: await payLink(String(d.student).toLowerCase()) } : {}), ...(ver ? { vtoken: await vtokenFor(String(d.student).toLowerCase()) } : {}) });
      }
      // Google sign-in instead of an emailed code: a one-time link for this computer; the page it opens
      // confirms the email (POST /auth/google) and the app sees it through "status".
      if (op === "google_start") {
        if (!env.GOOGLE_CLIENT_ID) return json({ error: "google_off" });
        const day = new Date(Date.now() - 864e5).toISOString();
        if (Number((await db.prepare("SELECT COUNT(*) AS n FROM gsign WHERE device_id=? AND at>?").bind(dev, day).first())?.n) >= 10) return json({ error: "rate_limited" }, 429);
        const n = hex(crypto.getRandomValues(new Uint8Array(16)));
        await db.batch([db.prepare("DELETE FROM gsign WHERE at<?").bind(day), db.prepare("INSERT INTO gsign (n,device_id,at,done) VALUES (?,?,?,0)").bind(n, dev, now())]);
        return json({ ok: true, url: String(env.SITE_URL || (newerOrSame(d && d.version, "0.6.5") ? SITE_URL : "https://lockqz.pages.dev")) + "/google?n=" + n });
      }
      if (!EMAIL_OK(email)) return json({ error: "bad_email" }, 400);
      const rosterName = async () => (await db.prepare("SELECT name FROM roster WHERE email=? AND name IS NOT NULL LIMIT 1").bind(email).first())?.name || null;
      const since = ms => new Date(Date.now() - ms).toISOString();
      // H5: limits per computer (5/h, 15/day), per RECIPIENT across computers (5/h, 10/day), per IP
      // (10/h) and global (MAIL_DAILY_MAX); half of the global budget is reserved for addresses on a
      // synced class list. One indexed read covers them all (events(event, ts)).
      const issue = () => issueEmailCode(dev, email);   // email a fresh code (rate-limited) -> null, or the error response
      // H10: before the code is typed, only a masked name ("J*** S***") is shown -- enough for the
      // student to see it is their class list, without revealing a classmate's full name.
      if (op === "check") { const nm = await rosterName(); return json({ email, found: !!nm, name: maskName(nm), codes: codesOn }); }
      // A computer in a quiz keeps its email until the quiz ends (else one paid email is handed from computer to
      // computer while each keeps its lock and password).
      if ((op === "token" || op === "code" || op === "send") && d?.student && String(d.student).toLowerCase() !== email && await db.prepare("SELECT 1 FROM locks WHERE device_id=? AND last_lock>?").bind(dev, since(120000)).first())
        return json({ error: "in_quiz", message: "Finish your quiz first." }, 409);
      if (op === "token") {
        const want = await vtokenFor(email), got = String(body.vtoken || "").toLowerCase();
        if (!want || !sameHex(got, want)) return json({ error: "bad_token" }, 403);
        await db.batch([
          db.prepare("UPDATE devices SET student=?, student_verified=1 WHERE device_id=?").bind(email, dev),
          db.prepare("DELETE FROM forgotten WHERE email=?").bind(email),
          db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind(dev, email, null, "email_verified", "token", now())]);
        return json({ ok: true, verified: true, student: email, vtoken: want });
      }
      const already = Number(d?.student_verified) === 1 && String(d?.student || "").toLowerCase() === email;
      if (op === "send") {
        if (!codesOn) {                       // codes off: accept after the roster check (pre-25-Oct behaviour)
          await db.prepare("UPDATE devices SET student=? WHERE device_id=? AND COALESCE(student_verified,0)=0").bind(email, dev).run();
          return json({ ok: true, bound: true, name: maskName(await rosterName()) });
        }
        return (await issue()) || json({ ok: true, sent: true, minutes: CODE_MS / 60000 });
      }
      if (op === "code") {
        // Re-submitting after success (double click, retried request) is a no-op, not a new email.
        if (already) return json({ ok: true, verified: true, name: await rosterName(), vtoken: await vtokenFor(email) });
        const row = await db.prepare("SELECT email, code_hash, expires, tries FROM email_codes WHERE device_id=?").bind(dev).first();
        if (!row || row.email !== email) return (await issue()) || json({ error: "no_code", resent: true });
        if (Date.now() > Number(row.expires)) return (await issue()) || json({ error: "expired", resent: true });
        const given = String(body.code || "").replace(/\D/g, "");
        if (!sameHex(await sha256hex(enc.encode(dev + ":" + given)), row.code_hash)) {
          // The 5th wrong try kills this code BEFORE a new one is asked for: if the new email is rate-limited
          // (429), the old code must not stay guessable without limit until it expires.
          if (Number(row.tries) + 1 >= CODE_TRIES) { await db.prepare("DELETE FROM email_codes WHERE device_id=?").bind(dev).run(); return (await issue()) || json({ error: "too_many_tries", resent: true }); }
          await db.prepare("UPDATE email_codes SET tries=tries+1 WHERE device_id=?").bind(dev).run();
          return json({ error: "wrong_code", tries_left: CODE_TRIES - Number(row.tries) - 1 });
        }
        await db.batch([
          db.prepare("UPDATE devices SET student=?, student_verified=1 WHERE device_id=?").bind(email, dev),
          db.prepare("DELETE FROM email_codes WHERE device_id=?").bind(dev),
          db.prepare("DELETE FROM forgotten WHERE email=?").bind(email),     // confirmed again = consent to be listed again
          db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind(dev, email, null, "email_verified", null, now())]);
        return json({ ok: true, verified: true, name: await rosterName(), vtoken: await vtokenFor(email) });
      }
      return json({ error: "bad op" }, 400);
    }

    if (p === "/install" && request.method === "POST") {
      const v = await verifyDevice(request, raw, db);
      if (!v.ok && (strict || await isRegistered(db, body.device_id))) return denied(v);
      const did = v.ok ? v.id : (typeof body.device_id === "string" ? body.device_id.trim() : "");
      if (!did || did.length > 120) return json({ error: "bad device id" }, 400);
      // C6: a repeat report with the same version/platform writes nothing (until a day has passed).
      await db.prepare("INSERT INTO devices (device_id,student,platform,version,installed_at,last_seen) VALUES (?,?,?,?,?,?) ON CONFLICT(device_id) DO UPDATE SET platform=excluded.platform,version=excluded.version,last_seen=excluded.last_seen WHERE devices.platform IS NOT excluded.platform OR devices.version IS NOT excluded.version OR devices.last_seen IS NULL OR devices.last_seen < ?")
        .bind(did, lowMail(str(body.student)), str(body.platform, 60), str(body.version, 60), now(), now(), new Date(Date.now() - 86400000).toISOString()).run();
      return json({ ok: true });
    }

    if (p === "/report" && request.method === "POST") {
      const v = await verifyDevice(request, raw, db);
      const { event, quiz_id, student } = body;
      // What the server writes into an unlock's record (its word on the end, when the lock began, how the computer ended
      // it, a hold) is never taken from the computer's own report: the live view relies on it.
      const detail = body.detail && typeof body.detail === "object" && !Array.isArray(body.detail)
        ? Object.fromEntries(Object.entries(body.detail).filter(([k]) => !["expected", "unexpected", "began", "ended", "held"].includes(k))) : body.detail;
      const ev = event || "heartbeat";
      const agentBeat = ev === "heartbeat" && /^(ext|agent)/.test(String(body.source || body.from || "helper"));
      if (v.ok && body.device_id && body.device_id !== v.id) return json({ error: "device mismatch" }, 400);
      if (!v.ok) {
        const claimed = body.device_id ? String(body.device_id) : null;
        const legacy = !strict && !(await isRegistered(db, claimed));
        // An unsigned heartbeat only shows the agent is alive: it may touch ext_seen, nothing else.
        if (ev === "heartbeat" && (agentBeat || !legacy)) {
          if (claimed && typeof quiz_id === "string" && /^\d+-\d+$/.test(quiz_id)) await db.prepare("UPDATE locks SET ext_seen=? WHERE device_id=? AND quiz_id=?").bind(now(), claimed, quiz_id).run();
          return json({ ok: true, verified: false });
        }
        if (!legacy) return denied(v);
      }
      const device_id = v.ok ? v.id : (body.device_id != null ? String(body.device_id).slice(0, 120) : null);
      const dev = v.ok ? v.dev : null;     // the device row (signed requests only; read once by verifyDevice)
      const signed = v.ok ? 1 : 0;
      const qidOk = typeof quiz_id === "string" && /^\d+-\d+$/.test(quiz_id) ? quiz_id : null;
      // D1 free plan = 100k row writes/day for everyone: one device may log at most 300 events a day (a real exam
      // day is ~10). Beyond that its reports are acknowledged and dropped (the lock rows already say what matters).
      // An unlock ASK over the limit is still answered (hold or not), only not logged: the limit must never let
      // a held block go early.
      const asking = ev === "unlock" && v.ok && !!detail && typeof detail === "object" && detail.ask === true;
      let skipLog = false;
      if (ev !== "heartbeat" && device_id) {
        const n = await db.prepare("SELECT COUNT(*) AS n FROM events WHERE device_id=? AND ts>=?").bind(device_id, new Date(Date.now() - 86400000).toISOString()).first();
        if (n && Number(n.n) >= 300) { if (!asking) return json({ ok: true, dropped: "too_many_reports" }, 429); skipLog = true; }
      }
      const studentStr = lowMail(str(student));
      // Unlock reports carry {reason} (quiz_submitted / quiz_left / quiz_tab_closed / cap ...): keep it
      // in the event detail so the live monitor can tell a clean submit from a mid-quiz unlock.
      const reason = typeof body.reason === "string" && body.reason ? body.reason.slice(0, 40) : null;
      let detailObj = reason ? (detail != null && detail !== "" ? { reason, detail } : { reason }) : detail;
      // A LOCAL unlock (asked on the student's own Mac - by the agent, or by anyone holding its token) is
      // checked against what the server knows: Brightspace's submission (Sync tab) after this lock began,
      // or the quiz's end. Neither = "unexpected": /live shows it red until Brightspace's completion time
      // proves the student had submitted. One read, only on signed local unlocks (rare).
      let hold = false;
      if (ev === "unlock" && v.ok && detail && typeof detail === "object" && typeof quiz_id === "string" && /^\d+-\d+$/.test(quiz_id) && detail.reason !== "cap" && detail.reason !== "quiz_submitted_server" && detail.reason !== "quiz_ended") {
        if (detail.ask === true) { try { const [o0, q0] = quiz_id.split("-"); await mailinRun({ ou: o0, qi: q0 }); } catch {} }   // a submission email not read yet
        const lk = {}, why = await serverUnlock(v.dev, v.id, quiz_id, true, lk, !!(detail.seen && typeof detail.seen === "object" && detail.seen.attempt === true && detail.seen.sub !== true));
        detailObj = { ...detail, ...(why ? { expected: why } : { unexpected: true }), ...(lk.began ? { began: lk.began } : {}) };
        // 29 Oct 2026: a helper that ASKS (detail.ask) keeps the block until the server can vouch for the end:
        // Brightspace's submission (Sync tab) or the quiz end. While the gate is running the professor is
        // proctoring and the Sync tab reports submissions within a round, so an unlock the server cannot
        // explain is held (the helper keeps beating; a later submission releases it through serverUnlock).
        // 22 Nov 2026 (LOCAL_HOLD, on unless "0"): gated or not, a quiz attempt is over only when Brightspace says so,
        // the quiz has ended, or the student's own computer saw the attempt end. Leaving the exam page (a closed tab,
        // the quiz list, another page) is not an end: AI stays off until one of those (the helper's failsafe cap
        // at the latest), so a student who steps out of an attempt and comes back never has AI in between.
        // The student's computer may still end it at once when its agent saw (seen, from 0.6.38 agents):
        //   sub: the exam's own submitted page replaced its attempt page in the same tab, or
        //   attempt: false: no attempt page of this exam at all during this lock.
        // An agent too old to say (no seen) keeps its "submitted" as before. A computer that was never given this
        // exam's LOCKqz password could not have started an attempt protected by it.
        if (!why && detail.ask === true) {
          const [ou, qi] = quiz_id.split("-");
          const g = await db.prepare("SELECT gated, password FROM quizzes WHERE ou=? AND qi=?").bind(ou, qi).first();
          let keep = g && Number(g.gated) === 1;
          if (!keep && String(env.LOCAL_HOLD ?? "1") !== "0") {
            const seen = detail.seen && typeof detail.seen === "object" ? detail.seen : null;
            const ends = detail.reason === "quiz_submitted" && (seen ? seen.sub === true : true) ? "agent_submit"
              : seen && seen.attempt === false ? "no_attempt" : null;
            if (ends) detailObj = { ...detailObj, ended: ends };
            // ... unless this computer itself saw the exam's attempt page (seen.attempt true): a teaching assistant's or
            // other staff's Preview needs no password, so that attempt is held like any other until it is turned in.
            else if (g && g.password && !(seen && seen.attempt === true) && !(await db.prepare("SELECT 1 FROM events WHERE device_id=? AND quiz_id=? AND event='password_released' LIMIT 1").bind(v.id, quiz_id).first()))
              detailObj = { ...detailObj, ended: "no_password" };
            else keep = true;
          }
          if (keep) {
            hold = true; detailObj = { ...detailObj, held: true };
            // A held helper asks again every 30 s: one 'unlock_held' row per 10 minutes is enough (free plan).
            if (!skipLog && await db.prepare("SELECT 1 FROM events WHERE device_id=? AND quiz_id=? AND event='unlock_held' AND ts>? LIMIT 1").bind(v.id, quiz_id, new Date(Date.now() - 600000).toISOString()).first()) skipLog = true;
          }
        }
      }
      // Every signed unlock of a quiz keeps when the lock it ends began (the live view matches it with that attempt).
      if (ev === "unlock" && v.ok && qidOk && !hold && !(detailObj && typeof detailObj === "object" && detailObj.began)) {
        const b = (await db.prepare("SELECT locked_at FROM locks WHERE device_id=? AND quiz_id=?").bind(v.id, qidOk).first())?.locked_at;
        if (b && detailObj && typeof detailObj === "object" && !Array.isArray(detailObj)) detailObj = { ...detailObj, began: b };
      }
      const detailStr = detailObj ? JSON.stringify(detailObj).slice(0, 2000) : null;
      // A developer-mode lock claim is logged as "dev_lock", so /live and /password find the few claims
      // through the index without reading every student's lock event.
      const evName = ev === "lock" && /"developer":true/.test(detailStr || "") ? "dev_lock" : hold ? "unlock_held" : String(ev).slice(0, 40);
      const st = [];
      // "install" (sent at every helper start): logged only when the version/platform changed or the
      // device was quiet for a day (C6); the device row keeps the reported version for the gap rule.
      const ver = str(body.version, 60), plat = str(body.platform, 60);
      const quietDay = !dev || !dev.last_seen || dev.last_seen < new Date(Date.now() - 7 * 86400000).toISOString();
      const changed = !!dev && ((ver && ver !== dev.version) || (plat && plat !== dev.platform));
      const logIt = ev !== "heartbeat" && (ev !== "install" || !dev || changed || quietDay);
      if (logIt && !skipLog) st.push(db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind(device_id||null, studentStr, qidOk, evName, detailStr, now()));
      if (device_id && !dev) st.push(db.prepare("INSERT OR IGNORE INTO devices (device_id,installed_at) VALUES (?,?)").bind(device_id, now()));
      if (ev === "install" && changed) st.push(db.prepare("UPDATE devices SET version=COALESCE(?,version), platform=COALESCE(?,platform) WHERE device_id=?").bind(ver, plat, device_id));
      // D1 free plan = 100k row writes/day: a heartbeat refreshes last_seen at most every 60 minutes
      // (an UPDATE that matches no row writes nothing). Real events always update it; the student
      // (indexed) is written only when it actually changes.
      if (ev === "heartbeat" || (ev === "install" && !logIt) || hold)
        st.push(db.prepare("UPDATE devices SET last_seen=? WHERE device_id=? AND (last_seen IS NULL OR last_seen < ?)").bind(now(), device_id||null, new Date(Date.now() - 3600000).toISOString()));
      else {
        st.push(db.prepare("UPDATE devices SET last_seen=? WHERE device_id=?").bind(now(), device_id||null));
        if (studentStr) st.push(db.prepare("UPDATE devices SET student=? WHERE device_id=? AND COALESCE(student_verified,0)<>1 AND student IS NOT ?").bind(studentStr, device_id||null, studentStr));
      }
      const clientIp = request.headers.get("CF-Connecting-IP") || null;
      // The helper went dark for longer than the live monitor's window and is now back: record the gap
      // (writes nothing in the normal case), so a later fresh lock cannot hide that AI may have been open.
      const verNow = dev ? dev.version : (qidOk ? (await db.prepare("SELECT version FROM devices WHERE device_id=?").bind(device_id||null).first())?.version : null);
      const gapRule = (ev === "lock" || (ev === "heartbeat" && !agentBeat)) && qidOk && newerOrSame(verNow, "0.4.0");
      if (gapRule) st.push(gapStmt(db, device_id, qidOk));
      if (ev === "lock" && qidOk)
        // The lock row carries a copy of the device's student/platform/student_verified (migrate_029), so
        // /live reads lock rows only; the devices triggers keep it in step. Same row: no extra write.
        st.push(db.prepare("INSERT INTO locks (device_id,quiz_id,last_lock,helper_seen,signed,ip,locked_at,student,platform,sv) SELECT ?,?,?,?,?,?,?,d.student,d.platform,COALESCE(d.student_verified,0) FROM (SELECT 1) one LEFT JOIN devices d ON d.device_id=? WHERE 1 ON CONFLICT(device_id,quiz_id) DO UPDATE SET last_lock=excluded.last_lock,helper_seen=excluded.helper_seen,signed=excluded.signed,ip=excluded.ip,locked_at=COALESCE(locks.locked_at,excluded.locked_at),student=excluded.student,platform=excluded.platform,sv=excluded.sv").bind(device_id, qidOk, now(), now(), signed, clientIp, now(), device_id));
      if (ev === "unlock" && qidOk && !hold)
        st.push(db.prepare("DELETE FROM locks WHERE device_id=? AND quiz_id=?").bind(device_id, qidOk));
      if (ev === "heartbeat" && qidOk) {
        // Only the helper's heartbeat keeps a lock alive; the agent's only proves the agent runs.
        if (agentBeat) st.push(db.prepare("UPDATE locks SET ext_seen=? WHERE device_id=? AND quiz_id=?").bind(now(), device_id, qidOk));
        else st.push(db.prepare("UPDATE locks SET last_lock=?, helper_seen=?, signed=?, ip=COALESCE(?,ip) WHERE device_id=? AND quiz_id=? AND last_lock<?").bind(now(), now(), signed, clientIp, device_id, qidOk, new Date(Date.now() - 20000).toISOString()));   // a beat storm writes nothing (20 s floor)
      }
      if (purgeDue()) st.push(...purgeStmts());   // retention without a Sync (same batch: no extra query)
      // A held block is answered (hold:true) even when D1's daily writes are used up (finals week on the free plan).
      try { await runBatches(db, st); } catch (e) { if (!(hold && WRITE_CAP(e))) throw e; }
      if (hold) return json({ ok: true, hold: true, beat_s: 30 });   // keep the block; beat every 30 s until released
      // C9: the server knows this student submitted (professor's Sync tab) or the quiz is over -> tell
      // the helper to unlock now. Only for the helper's own signed lock/heartbeat (old clients ignore it).
      if (v.ok && qidOk && (ev === "lock" || (ev === "heartbeat" && !agentBeat))) {
        const u = await serverUnlock(dev, device_id, qidOk);
        if (u) return json({ ok: true, unlock: true, reason: u, beat_s: beatSecs(env) });
        // Exam rules (RULES_ON): what the professor lets students use in this exam, again with every heartbeat of a
        // locked computer, so a change made during the exam reaches the computers already in it (the /password answer
        // gave them the rules at the start). Same one read as /password; the helper uses it only for the quiz it holds
        // rules for.
        if (ev === "heartbeat" && rulesOn(env)) {
          const [ro, rq] = qidOk.split("-");
          const rr = await db.prepare("SELECT rules FROM quiz_rules WHERE ou=? AND qi IN (?, '*') ORDER BY qi='*' LIMIT 1").bind(ro, rq).first();
          return json({ ok: true, beat_s: beatSecs(env), rules: ruleSent(ruleOf(rr?.rules) || ruleOf({ p: "open" })) });
        }
        return json({ ok: true, beat_s: beatSecs(env) });
      }
      return json({ ok: true });
    }

    // Release the quiz/course password ONLY while this device is locked for this page. The request
    // and the lock must both be signed by the device's key (strict mode / registered devices).
    // Before a quiz page locks (apps 0.6.13+): is it LOCKqz's? A class or exam not using LOCKqz is never
    // locked at all (no app closed, AI never off). Signed by the device; reads only. No answer -> the app
    // locks as before, and /password decides.
    if (p === "/covered" && request.method === "POST") {
      const v = await verifyDevice(request, raw, db);
      if (!v.ok) return denied(v);
      const qurl = String(body.url || ""), { qi, ou } = ids(qurl);
      if (!/^\d+$/.test(String(qi || "")) || !/^\d+$/.test(String(ou || ""))) return json({ covered: true });
      const qhost = hostOf(qurl);
      if (qhost && !bsHosts(env).includes(qhost)) return json({ covered: false, reason: "other_school" });
      return (await examNotOurs(ou, qi)) ? json({ covered: false, reason: "not_protected" }) : json({ covered: true });
    }
    if (p === "/password" && request.method === "POST") {
      const v = await verifyDevice(request, raw, db);
      const claimed = body.device_id ? String(body.device_id) : "";
      if (!v.ok && (strict || await isRegistered(db, claimed))) return denied(v, { password: null });
      const device_id = v.ok ? v.id : claimed;
      const qurl = String(body.url || "");
      const { qi, ou } = ids(qurl);
      if (!/^\d+$/.test(String(qi||"")) || !/^\d+$/.test(String(ou||""))) return json({ password: null, reason: "bad quiz url" }, 400);
      // C10: USC first -- a quiz on another school's Brightspace is not ours to unlock.
      const qhost = hostOf(qurl);
      if (qhost && !bsHosts(env).includes(qhost)) return json({ password: null, reason: "other_school" }, 403);
      const lockId = `${ou}-${qi}`;
      const lk = await db.prepare("SELECT last_lock, signed FROM locks WHERE device_id=? AND quiz_id=?").bind(device_id, lockId).first();
      let fresh = lk && (Date.now() - Date.parse(lk.last_lock) < 60000) && (!(strict || v.ok) || Number(lk.signed) === 1);
      // C1: a request signed with the helper's device key is itself fresh proof of the lock, so the
      // helper no longer sends a heartbeat before each password request. The lock row is refreshed
      // here (only when it is older than the 60 s rule; a long silence is recorded as a gap first).
      if (!fresh && v.ok && lk) {
        const st = [];
        if (newerOrSame(v.dev?.version, "0.4.0")) st.push(gapStmt(db, device_id, lockId));
        st.push(db.prepare("UPDATE locks SET last_lock=?, helper_seen=?, signed=1, ip=COALESCE(?,ip) WHERE device_id=? AND quiz_id=?").bind(now(), now(), request.headers.get("CF-Connecting-IP") || null, device_id, lockId));
        // D1 daily write cap reached: the signed request is still the lock's proof -> never fail the exam.
        try { await runBatches(db, st); } catch (e) { if (!WRITE_CAP(e)) throw e; }
        fresh = true;
      }
      if (!fresh) return json({ password: null, reason: "not locked" }, 403);
      const devLk = await db.prepare("SELECT 1 FROM events e JOIN devices d ON d.device_id=e.device_id WHERE e.device_id=? AND e.quiz_id=? AND (e.event='dev_lock' OR (e.event='lock' AND e.detail LIKE '%\"developer\":true%')) AND lower(COALESCE(d.student,'')) NOT IN (SELECT lower(email) FROM teachers WHERE role='admin') LIMIT 1").bind(device_id, lockId).first();
      if (devLk) return json({ password: null, reason: "not locked" }, 403);   // dev mode is admin-only
      // Per-class scope (Anthony 27 Oct): LOCKqz only locks and charges in a class whose own professor
      // signed up (active + synced + on). Any other Brightspace quiz is not ours -> the app restores AI,
      // and no student is charged and nothing is reported.
      // ... and per exam (one the dashboard shows as "Not protected"): AI back, nothing charged.
      if (await examNotOurs(ou, qi)) return json({ password: null, reason: "not_protected" }, 200);
      // The exam is already on this computer's screen without a password from LOCKqz (a teaching assistant's or other
      // staff's Preview, which needs none; an attempt page): what the professor chose for the exam applies at once,
      // whatever the answer below (not paid, email not confirmed, not open yet ...). A start page waits for the password.
      const inExam = rulesOn(env) && inExamUrl(qurl);
      const examRules = async () => { const rr = await db.prepare("SELECT rules FROM quiz_rules WHERE ou=? AND qi IN (?, '*') ORDER BY qi='*' LIMIT 1").bind(ou, qi).first().catch(() => null);
        return ruleSent(ruleOf(rr?.rules) || ruleOf({ p: "open" })); };
      const held = async (o, status) => json(inExam ? { ...o, rules: await examRules() } : o, status);
      // Virtual machine: LOCKqz inside a VM locks only the VM; the real computer around it keeps AI.
      // No password (the admin may test in one). Logged once per quiz for the professor's live view.
      const vmKind = typeof body.vm === "string" ? body.vm.trim().slice(0, 40) : "";
      if (vmKind) {
        const vd = v.ok ? v.dev : await db.prepare("SELECT student, student_verified FROM devices WHERE device_id=?").bind(device_id).first();
        const adminVm = !!vd && Number(vd.student_verified) === 1 && !!env.ADMIN_EMAIL && String(vd.student || "").toLowerCase() === String(env.ADMIN_EMAIL).toLowerCase();
        if (!adminVm) {
          try { await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) SELECT ?,?,?,'vm',?,? WHERE NOT EXISTS (SELECT 1 FROM events WHERE device_id=? AND quiz_id=? AND event='vm')").bind(device_id, vd?.student || null, lockId, vmKind, now(), device_id, lockId).run(); }
          catch (e) { if (!WRITE_CAP(e)) throw e; }
          return json({ password: null, reason: "vm" }, 403);
        }
      }
      // Student fee: no password until this semester's fee is paid (matched automatically from Zelle / bank alerts).
      const stu = v.ok ? v.dev : (feeOn() ? await db.prepare("SELECT student, student_verified FROM devices WHERE device_id=?").bind(device_id).first() : null);
      if (feeOn()) {
        // With email codes on, only a CONFIRMED email counts: an unverified device cannot claim a
        // professor's (fee-exempt) or a paid classmate's email just by reporting it.
        // Always a CONFIRMED email while the fee is on (even if email codes are off): a typed email
        // is never enough to ride on someone else's payment.
        const unconfirmed = Number(stu?.student_verified) !== 1;
        const who = unconfirmed ? null : stu?.student;
        if (!(await studentPaidNow(who))) return unconfirmed
          ? held({ password: null, reason: "verify", needs_verify: true }, 402)   // no pay block: the agent re-runs email setup
          : held({ password: null, reason: "unpaid", recheck: PAY_RECHECK_S, pay: oldAppPay(await oldAppUrl(await payInfo(who), v.ok ? v.dev : null), v.ok ? v.dev : null) }, 402);
        // One payment = one student. A paid email cannot be shared: (1) never on two computers in a quiz
        // at the same time; (2) at most 2 computers per email (seen in the last 30 days, not revoked).
        // Staff (professors / admin) are exempt.
        const wl = String(who).toLowerCase();
        if (!isExempt(env, wl) && !(await db.prepare("SELECT 1 FROM teachers WHERE email=? AND (role='admin' OR verified=1)").bind(wl).first())) {
          const sh = await db.prepare(`SELECT
              (SELECT COUNT(DISTINCT l.device_id) FROM locks l JOIN devices d ON d.device_id=l.device_id WHERE d.student=? AND d.student_verified=1 AND COALESCE(d.revoked,0)=0 AND l.device_id<>? AND l.last_lock>?) AS live,
              (SELECT COUNT(*) FROM (SELECT device_id FROM devices WHERE student=? AND student_verified=1 AND COALESCE(revoked,0)=0 AND device_id<>? AND last_seen>?
                 UNION SELECT e.device_id FROM events e JOIN devices d2 ON d2.device_id=e.device_id WHERE e.event='password_released' AND e.student=? AND e.device_id<>? AND e.ts>? AND COALESCE(d2.revoked,0)=0)) AS other`)
            .bind(wl, device_id, new Date(Date.now() - 120000).toISOString(), wl, device_id, new Date(Date.now() - 30 * 864e5).toISOString(), wl, device_id, new Date(Date.now() - 30 * 864e5).toISOString()).first();
          if (Number(sh?.live) > 0) return held({ password: null, reason: "in_use", error: "This email is in a quiz on another computer." }, 402);
          if (Number(sh?.other) >= 2) return held({ password: null, reason: "too_many_devices", error: "This email is already used on 2 computers. Email support@lockqz.com to remove one." }, 402);
        }
      }
      // The professor's assistive-tool allowance for this student (only a CONFIRMED email counts while codes are on).
      const assistWho = stu && stu.student && (!codesOn || Number(stu.student_verified) === 1) ? String(stu.student).toLowerCase() : null;
      // Everything about this quiz in ONE read: LOCKqz password + gate state, Brightspace dates, a
      // password still waiting to be removed from Brightspace (I-M9). The old course-wide static password
      // (courses.password, set by the retired /course page) is never released: it skipped the gate and
      // rotation rules. Every quiz is protected one by one (Sync's protect-by-default).
      // Exam rules (RULES_ON): the exam's own rule, else its class's ('*'), in the same read.
      const rOn = rulesOn(env);
      const q = await db.prepare("SELECT q.password AS password, q.gated AS gated, q.bs_code AS bs_code, q.sa_keep AS sa_keep, b.start_date AS start_date, b.end_date AS end_date, b.over_min AS over_min, (SELECT password FROM pending_clear WHERE ou=? AND qi=?) AS pc, (SELECT tools FROM assist WHERE ou=? AND email=?) AS assist, " + (rOn ? "(SELECT rules FROM quiz_rules WHERE ou=? AND qi IN (?, '*') ORDER BY qi='*' LIMIT 1) AS rules, " : "") + "b.qi AS bq FROM (SELECT 1) one LEFT JOIN quizzes q ON q.ou=? AND q.qi=? LEFT JOIN bs_quizzes b ON b.ou=? AND b.qi=?")
        .bind(ou, qi, ou, assistWho, ...(rOn ? [ou, qi] : []), ou, qi, ou, qi).first();
      const gated = Number(q?.gated) === 1;
      // C2: the start check applies only while the quiz is GATED (the gate hides the quiz, so LOCKqz
      // decides who may enter and when). Otherwise Brightspace enforces its own start date and every
      // accommodation itself. A student in the gate's kept special-access list (accommodation) may
      // have an earlier window, so they pass the start check.
      let accommodated = false;
      if (gated && q.sa_keep) {
        let keep = []; try { keep = JSON.parse(q.sa_keep).map(String); } catch {}
        if (keep.length) {
          const sk = stu?.student || (await db.prepare("SELECT student FROM devices WHERE device_id=?").bind(device_id).first())?.student;
          const who = sk ? await db.prepare("SELECT user_id FROM roster WHERE ou=? AND (email=? OR lower(name)=?) LIMIT 1").bind(ou, String(sk).toLowerCase(), String(sk).toLowerCase()).first() : null;
          accommodated = !!(who && who.user_id && keep.includes(String(who.user_id)));
        }
      }
      if (gated && q.start_date && Date.now() < Date.parse(q.start_date) && !accommodated)
        return held({ password: null, reason: "not started", start: q.start_date }, 403);
      // Give the student EXACTLY what is in Brightspace: the code the Sync tab last confirmed writing
      // (gated quiz) or the quiz's fixed LOCKqz password (protected, not gated). Never a computed code,
      // so a closed or sleeping Sync tab can never cause a wrong password. A quiz turned off moments
      // before the exam still holds our password in Brightspace until the next Sync removes it, so that
      // password keeps being released until then (pending_clear).
      // REQUIRE_GATE: a protected quiz that can still be taken is only opened through the gate. Its
      // professor is emailed (at most once an hour per quiz) to open the Sync tab; the app keeps asking.
      const preGate = !!q?.start_date && !isNaN(Date.parse(q.start_date)) && Date.now() < Date.parse(q.start_date) - GATE_LEAD_MS;
      if (gateRequired() && q?.password && !gated && !preGate && !(q.end_date && Date.now() > Date.parse(q.end_date))) {
        await nudgeGate(ou, qi);
        return held({ password: null, reason: "gate_off" }, 402);
      }
      const rot = gated && q.bs_code ? q.bs_code : null;
      const given = rot || q?.password || q?.pc || null;
      if (!given && !q?.bq) await nudgeUnsynced(ou, qi);   // a quiz newer than the professor's last Sync
      // Logged once per device + quiz + released code (+ IP): agents re-ask often, and every repeat
      // would be a row written (D1 Free: 100k/day). A new code or a new IP is logged again.
      if (given) {
        const det = JSON.stringify({ verified: v.ok, ip: request.headers.get("CF-Connecting-IP") || null, v: (await sha256hex(enc.encode(lockId + ":" + given))).slice(0, 8) });
        // A gated quiz's code changes every 5 min: a new code for the same device + quiz + IP is not a new
        // row (5 rows written each with the indexes); the first release keeps its code hash.
        const pre = gated ? det.slice(0, det.indexOf(',"v":')) : det;
        await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) SELECT ?,(SELECT student FROM devices WHERE device_id=?),?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM events WHERE device_id=? AND quiz_id=? AND event='password_released' AND substr(detail,1,length(?))=?)")
          .bind(device_id, device_id, lockId, "password_released", det, now(), device_id, lockId, pre, pre).run().catch(e => { if (!WRITE_CAP(e)) throw e; });
      }
      // C2: end = the quiz's Brightspace end (the helper's failsafe cap = end + 15 min) ONLY while the
      // quiz is gated (LOCKqz then knows the accommodations) and this student is not accommodated.
      // Otherwise null -> the helper's 6 h failsafe: special access the server cannot see (makeup exams,
      // a later personal end date) or an end changed in Brightspace since the last Sync must never cut
      // a student's lock short.
      // The end sent is the LATEST moment an attempt may still run (end + time limit x accommodation, see
      // latestEndMs), so a student who starts late or has extra time is never released mid-attempt.
      const end = gated && q?.end_date && !accommodated && !isNaN(latestEndMs(q.end_date, q.over_min)) ? new Date(latestEndMs(q.end_date, q.over_min)).toISOString() : null;
      // Gated: the code changes only at the next 5-min bucket (+ the Sync tab's round), so the agent may
      // wait until then; older agents ignore it and keep their 15 s schedule.
      // Only when Brightspace already holds this bucket's code (else the Sync tab is about to change it).
      let recheck = null;
      if (rot) { const b = minuteBucket();
        if (rot === await rotatingPw(env.ROT_SECRET || env.TEACHER_KEY || "lqz-fallback", ou, qi, b)) recheck = Math.max(15, Math.ceil(((b + 1) * ROT_MS + 40000 - Date.now()) / 1000)); }
      const assist = given ? assistList(q?.assist) : [];
      // What the professor lets students use in this exam (none set: the default, "Notes + internet").
      const rules = (given || inExam) && rOn ? ruleSent(ruleOf(q?.rules) || ruleOf({ p: "open" })) : null;
      return json({ password: given, lockId, end, ...(recheck ? { recheck } : {}), ...(assist.length ? { assist } : {}), ...(rules ? { rules } : {}) });
    }

    if (p === "/match" && request.method === "POST") {
      const { qi, ou } = ids(String(body.url || ""));
      if (qi) { const q = await db.prepare("SELECT quiz_id FROM quizzes WHERE qi=?").bind(qi).first(); if (q) return json({ match:true, quiz_id:q.quiz_id }); }
      if (ou) { const c = await db.prepare("SELECT ou FROM courses WHERE ou=?").bind(ou).first(); if (c) return json({ match:true, quiz_id:`${ou}-${qi||"x"}` }); }
      return json({ match: false });
    }

    // Admin: revoke a device (e.g. one caught faking a lock). Its signed requests are refused.
    if (p === "/revoke-device" && request.method === "POST") {
      if (!me?.admin) return json({ error: "admin only" }, 401);
      const r = await db.prepare("UPDATE devices SET revoked=1 WHERE device_id=?").bind(String(body.device_id || "")).run();
      return r.meta.changes ? json({ ok: true }) : json({ error: "no such device" }, 404);
    }

    // ---- teacher accounts ----
    // Professor sign-up, step 1: LOCKqz emails a 6-digit code to the address (the students' code limits and mail
    // budget). Typing it back proves the person owns the inbox, so the account is vouched -- the standing an admin
    // invite gives -- and a professor whose email is already on a course roster claims it with no invite.
    if (p === "/signup/code" && request.method === "POST") {
      const email = eduFix(String(body.email||"").trim().toLowerCase());
      if (!EMAIL_OK(email)) return json({ error:"enter a valid email" }, 400);
      if (!codesOn) return json({ error:"off", message:"Email codes are off right now. Use Sign in with Google." }, 503);
      const ex = await db.prepare("SELECT role, vouched, verified FROM teachers WHERE email=?").bind(email).first();
      if (ex && (ex.role === "admin" || Number(ex.vouched) === 1 || Number(ex.verified) === 1)) return json({ error:"that email already has an account — log in instead" }, 409);
      if (await lockedOnly(email)) return json({ error:"student_email", message: STUDENT_EMAIL_MSG }, 403);
      return (await issueEmailCode("prof:" + email, email, "prof")) || json({ ok:true, email });
    }
    if (p === "/signup" && request.method === "POST") {
      const email = eduFix(String(body.email||"").trim().toLowerCase()), pw = String(body.password||"");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error:"enter a valid email" }, 400);
      if (pw.length < 8) return json({ error:"password must be at least 8 characters" }, 400);
      // An instructor email that an admin/verified professor has already put on a trusted roster is a
      // real professor's identity. Self-signup can't claim it without proof that the person owns the inbox:
      // an admin invite code for that email, or the 6-digit code LOCKqz emailed to it (/signup/code). So a
      // student can't pre-register bristow@usc.edu.
      const codeUp = String(body.invite||"").trim().toUpperCase();
      const invPre = codeUp ? await db.prepare("SELECT email FROM invites WHERE code=? AND used_at IS NULL AND (email IS NULL OR email=?) AND (created_at IS NULL OR created_at > ?)").bind(codeUp, email, inviteCutoff(env)).first() : null;
      // The emailed code (used when there is no invite): 15 minutes, 5 tries, only its hash is stored.
      let proved = false;
      const ecode = String(body.code||"").replace(/\D/g, "");
      if (!invPre && ecode) {
        const dev = "prof:" + email;
        const row = await db.prepare("SELECT email, code_hash, expires, tries FROM email_codes WHERE device_id=?").bind(dev).first();
        if (!row || row.email !== email || Number(row.expires) < Date.now()) return json({ error:"code_expired", message:"That code expired. Press Create account to get a new one." }, 400);
        if (!sameHex(await sha256hex(enc.encode(dev + ":" + ecode)), row.code_hash)) {
          if (Number(row.tries) + 1 >= CODE_TRIES) { await db.prepare("DELETE FROM email_codes WHERE device_id=?").bind(dev).run(); return json({ error:"too_many_tries", message:"Too many wrong codes. Press Create account to get a new one." }, 400); }
          await db.prepare("UPDATE email_codes SET tries=tries+1 WHERE device_id=?").bind(dev).run();
          return json({ error:"wrong_code", message:"Wrong code. Check your email and try again." }, 400);
        }
        if (await lockedOnly(email)) return json({ error:"student_email", message: STUDENT_EMAIL_MSG }, 403);
        proved = true;
      }
      const dup = await db.prepare("SELECT id, role, verified, vouched FROM teachers WHERE email=?").bind(email).first();
      // An account nobody vouched for (no invite) and that never verified may be squatting a
      // professor's email. The real professor's invite for that exact email takes it over (below).
      const squat = dup && (proved || (invPre && invPre.email === email)) && dup.role !== "admin" && Number(dup.vouched) !== 1 && Number(dup.verified) !== 1;
      if (dup && !squat) return json({ error:"that email already has an account — log in instead" }, 409);
      if (!invPre && !proved) {
        const claimed = await db.prepare(`SELECT 1 FROM roster r WHERE r.email=? AND ${INSTR_SQL} AND ${TRUSTED_TC} LIMIT 1`).bind(email).first();
        if (claimed) return json({ error:"This email belongs to a professor on a course roster. Press Create account to get an emailed code that claims it." }, 409);
      }
      // The first account on the site is the admin. Anyone can still make an account after that (the
      // site only offers sign-up through an invite link), but it is UNVERIFIED and can protect nothing.
      // Only an INVITED (vouched) account can verify -- by syncing a course whose trusted roster lists
      // its email as Instructor. Without that, anyone could sign up as bristow@usc.edu before his roster
      // is seeded and later "verify" as him. The invite also sets the paid window.
      // Self-signup (no valid invite): counted per address and hour, checked before any password hashing or row
      // is written.
      if (!invPre && !proved) {
        if (!(await ipRoom("signup", IP_SIGNUP))) return json({ error:"too many sign-ups from here — try again in an hour" }, 429);
      }
      const n = (await db.prepare("SELECT COUNT(*) AS n FROM teachers").first()).n;
      let inv = null;
      {
        const code = String(body.invite||"").trim().toUpperCase();
        if (code) {
          inv = await db.prepare("SELECT code,email,active_until,used_at,created_at FROM invites WHERE code=?").bind(code).first();
          if (inv && !inv.used_at && (!inv.email || inv.email === email) && (inv.created_at == null || inv.created_at > inviteCutoff(env))) {
            const u = await db.prepare("UPDATE invites SET used_at=?, used_by=? WHERE code=? AND used_at IS NULL").bind(now(), email, inv.code).run();
            if (!u.meta.changes) inv = null;   // lost the race — treat as no invite
          } else inv = null;
        }
      }
      if (squat && !inv && !proved) return json({ error:"that email already has an account — log in instead" }, 409);
      const id = squat ? dup.id : rid(10), salt = rid(16), token = hex(crypto.getRandomValues(new Uint8Array(24)));
      const nm = (await profName(body.name, email)) || null;
      // vouched = the admin vouched for whoever holds this account (an invite, or the first/admin
      // account). Only a vouched account can ever become a verified professor: a self-made account
      // proves nothing about owning its email, so it could otherwise claim a professor's identity.
      const vouched = (inv || n === 0 || proved) ? 1 : 0;
      if (squat) {
        await db.prepare("DELETE FROM teacher_courses WHERE teacher_id=?").bind(id).run();
        await db.prepare("UPDATE teachers SET name=?, pw_hash=?, salt=?, token=?, sync_key=NULL, bs_user_id=NULL, verified=0, vouched=1, active_until=?, created_at=? WHERE id=?")
          .bind(nm, await hashPw(pw,salt,PEPPER), salt, token, inv ? inv.active_until : null, now(), id).run();
      } else {
        // Two sign-ups for one email at the same moment (a double click): the second is told the account exists.
        try { await db.prepare("INSERT INTO teachers (id,email,name,pw_hash,salt,token,created_at,role,active_until,vouched) VALUES (?,?,?,?,?,?,?,?,?,?)")
          .bind(id, email, nm, await hashPw(pw,salt,PEPPER), salt, token, now(), n===0?"admin":"teacher", inv ? inv.active_until : null, vouched).run(); }
        catch (e) { if (!/UNIQUE/i.test(String(e && e.message || e))) throw e; return json({ error:"that email already has an account — log in instead" }, 409); }
      }
      if (proved) await db.batch([db.prepare("DELETE FROM email_codes WHERE device_id=?").bind("prof:" + email),   // one code, one account
        db.prepare("UPDATE invites SET used_at=?, used_by=? WHERE email=? AND used_at IS NULL").bind(now(), email, email),   // a waiting invite is moot
        db.prepare("INSERT INTO invites (code,email,active_until,created_at,used_at,used_by) VALUES (?,?,?,?,?,?)").bind("self-" + rid(10), email, null, now(), now(), email)]);   // the email is confirmed
      else if (inv) await db.prepare("UPDATE invites SET used_at=?, used_by=? WHERE email=? AND used_at IS NULL").bind(now(), email, email).run();   // a second invite for this email is moot too
      // Welcome email (HTML): the two steps. Sent in the background; sign-up never waits for Gmail.
      if (mailOn(env) && welcomeMail(env)) { const w = MAIL.welcome({ last: lastName(nm), free: isExempt(env, email), pay: !isExempt(env, email) && !(inv && inv.active_until && inv.active_until >= laToday()) && n !== 0, gate: gateRequired() });
        const go = mailOut(email, w.subject, w.text, { html: w.html }, "auto").catch(() => {});
        if (typeof context.waitUntil === "function") context.waitUntil(go); else await go; }
      return json({ token, email, name: nm });
    }
    // Google sign-in (public): a computer's one-time setup (body.n, from /verify google_start) or a
    // professor signing in to the dashboard. Failures share the sign-in limit of /login (per IP).
    if (p === "/auth/google" && request.method === "POST") {
      const ip = clientIp, since = new Date(Date.now() - 900000).toISOString();
      // Only Google sign-ins that failed from this address count (a wrong password typed at /login from the same
      // campus address never holds up a Google sign-in); past 30, a failure is answered but no longer logged.
      const lf = await db.prepare("SELECT COUNT(*) AS n FROM events WHERE event='login_fail' AND " + RL_EV + " AND ts>? AND device_id=? AND substr(detail,1,7)='google:'").bind(since, "ip:" + ip).first();
      const n = typeof body.n === "string" && /^[0-9a-f]{32}$/.test(body.n) ? body.n : null;
      const g = await verifyGoogleIdToken(env, body.credential, n);
      if (!g.ok) {
        if (g.why !== "off" && Number(lf?.n) < 30) await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind("ip:" + ip, null, null, "login_fail", "google:" + g.why, now()).run();
        return json({ error: g.why === "off" ? "Google sign-in is off." : "Google sign-in failed. Try again." }, g.why === "off" ? 404 : 401);
      }
      if (n) {
        const row = await db.prepare("SELECT device_id, at, done FROM gsign WHERE n=?").bind(n).first();
        if (!row || Number(row.done) === 1 || Date.now() - Date.parse(row.at) > 30 * 60000) return json({ error: "This link expired. Start again from LOCKqz on your computer." }, 410);
        const hd = String(env.GOOGLE_HD ?? "usc.edu").trim().toLowerCase();
        if (hd && g.hd !== hd && !g.email.endsWith("@" + hd)) return json({ error: "Use your " + hd + " Google account." }, 403);
        // A computer in a quiz keeps its email until the quiz ends (as with email codes).
        const d = await db.prepare("SELECT student FROM devices WHERE device_id=?").bind(row.device_id).first();
        if (d?.student && String(d.student).toLowerCase() !== g.email && await db.prepare("SELECT 1 FROM locks WHERE device_id=? AND last_lock>?").bind(row.device_id, new Date(Date.now() - 120000).toISOString()).first())
          return json({ error: "Finish your quiz first." }, 409);
        await db.batch([
          db.prepare("UPDATE devices SET student=?, student_verified=1 WHERE device_id=?").bind(g.email, row.device_id),
          db.prepare("DELETE FROM email_codes WHERE device_id=?").bind(row.device_id),
          db.prepare("DELETE FROM forgotten WHERE email=?").bind(g.email),
          db.prepare("UPDATE gsign SET done=1, email=? WHERE n=?").bind(g.email, n),
          db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind(row.device_id, g.email, null, "email_verified", "google", now())]);
        return json({ ok: true, email: g.email });
      }
      const t = await db.prepare("SELECT id,email,name,token,role,vouched,verified,active_until FROM teachers WHERE email=?").bind(g.email).first();
      // No account yet, or only one nobody vouched for that never verified (it may be squatting this email): Google
      // has just proved this person owns the address, so it becomes their account, vouched (as an emailed sign-up
      // code makes it). School Google accounts only (GOOGLE_HD); students and TAs on a class list never get one.
      if (!t || (t.role !== "admin" && Number(t.vouched) !== 1 && Number(t.verified) !== 1)) {
        const hd = String(env.GOOGLE_HD ?? "usc.edu").trim().toLowerCase();
        if (hd && g.hd !== hd && !g.email.endsWith("@" + hd)) return json({ error: "No LOCKqz professor account for " + g.email + ". Use your " + hd + " Google account." }, 404);
        if (await lockedOnly(g.email)) return json({ error: STUDENT_EMAIL_MSG }, 403);
        if (!(await ipRoom("signup", IP_SIGNUP))) return json({ error: "too many sign-ups from here — try again in an hour" }, 429);
        const salt = rid(16), token = hex(crypto.getRandomValues(new Uint8Array(24)));
        // A random password nobody knows: Google signs them in (a password can be set later).
        const pwh = await hashPw(hex(crypto.getRandomValues(new Uint8Array(24))), salt, PEPPER), name = g.name || t?.name || (await rosterName(g.email)) || null;
        if (t) await db.batch([
            db.prepare("DELETE FROM teacher_courses WHERE teacher_id=?").bind(t.id),
            db.prepare("UPDATE teachers SET name=?, pw_hash=?, salt=?, token=?, sync_key=NULL, bs_user_id=NULL, verified=0, vouched=1, created_at=? WHERE id=?").bind(name, pwh, salt, token, now(), t.id)]);
        else try { await db.prepare("INSERT INTO teachers (id,email,name,pw_hash,salt,token,created_at,role,active_until,vouched) VALUES (?,?,?,?,?,?,?,?,?,?)")
            .bind(rid(10), g.email, name, pwh, salt, token, now(), "teacher", null, 1).run(); }
          catch (e) { if (!/UNIQUE/i.test(String(e && e.message || e))) throw e; return json({ error:"Please try again." }, 409); }   // the same sign-in twice at the same moment
        await db.batch([db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind("ip:" + ip, null, null, "signup", "google", now()),
          db.prepare("UPDATE invites SET used_at=?, used_by=? WHERE email=? AND used_at IS NULL").bind(now(), g.email, g.email),
          db.prepare("INSERT INTO invites (code,email,active_until,created_at,used_at,used_by) VALUES (?,?,?,?,?,?)").bind("self-" + rid(10), g.email, null, now(), now(), g.email)]);   // Google confirmed the email
        if (mailOn(env) && welcomeMail(env)) { const w = MAIL.welcome({ last: lastName(name), free: isExempt(env, g.email), pay: !isExempt(env, g.email) && !(t && t.active_until && t.active_until >= laToday()), gate: gateRequired() });
          const go = mailOut(g.email, w.subject, w.text, { html: w.html }, "auto").catch(() => {});
          if (typeof context.waitUntil === "function") context.waitUntil(go); else await go; }
        return json({ token, email: g.email, name, created: true });
      }
      let token = t.token;
      if (!token) { token = hex(crypto.getRandomValues(new Uint8Array(24))); await db.prepare("UPDATE teachers SET token=? WHERE id=?").bind(token, t.id).run(); }
      return json({ token, email: t.email, name: t.name });
    }
    if (p === "/login" && request.method === "POST") {
      const email = eduFix(String(body.email||"").trim().toLowerCase()), pw = String(body.password||"");
      const ip = clientIp;
      const lkey = `login:${email}:${ip}`, since = new Date(Date.now()-900000).toISOString();
      // A professor is never told to wait (owner, 14 Dec 2026): every try is answered. Wrong tries are logged up to
      // 30 per IP per 15 min, so tries from one IP cannot write unlimited rows. Index: events(event, ts).
      const lf = await db.prepare("SELECT COALESCE(SUM(device_id=?),0) AS ipn FROM events WHERE event='login_fail' AND " + RL_EV + " AND ts>?").bind("ip:" + ip, since).first();
      const t = await db.prepare("SELECT id,email,name,pw_hash,salt,token FROM teachers WHERE email=?").bind(email).first();
      const chk = t ? await checkPw(pw, t.salt, t.pw_hash, PEPPER) : { ok: false };
      if (!chk.ok) {
        if (Number(lf.ipn) < 30) await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind("ip:" + ip,null,null,"login_fail",lkey,now()).run();
        // An email with no account says so (a mistyped address is the usual reason; sign-up tells the same).
        return t ? json({ error:"wrong email or password" }, 401) : json({ error:"no_account", message:NO_ACCOUNT }, 401);
      }
      let token = t.token;
      // Old 100k-round hash (too slow for the Workers Free CPU limit): re-hash it now, transparently.
      if (chk.rehash) { const salt = rid(16); await db.prepare("UPDATE teachers SET pw_hash=?, salt=? WHERE id=?").bind(await hashPw(pw, salt, PEPPER), salt, t.id).run(); }
      if (!token) { token = hex(crypto.getRandomValues(new Uint8Array(24))); await db.prepare("UPDATE teachers SET token=? WHERE id=?").bind(token, t.id).run(); }
      return json({ token, email: t.email, name: t.name });
    }
    if (p === "/forgot" && request.method === "POST") {
      const email = eduFix(String(body.email||"").trim().toLowerCase());
      const t = await db.prepare("SELECT id FROM teachers WHERE email=?").bind(email).first().catch(()=>null);
      // No account under that email (a mistyped address): say so, so the professor fixes it instead of waiting for a code.
      if (!t) return json({ error:"no_account", message:NO_ACCOUNT }, 404);
      // At most one request per email per hour and 10 per IP per hour (else nothing is written).
      const hr = new Date(Date.now() - 3600000).toISOString();
      if (t) await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) SELECT ?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM events WHERE event='reset_request' AND " + RL_EV + " AND ts>? AND detail=?) AND (SELECT COUNT(*) FROM events WHERE event='reset_request' AND " + RL_EV + " AND ts>? AND device_id=?) < 10")
        .bind("ip:" + clientIp,null,null,"reset_request",email,now(), hr, email, hr, "ip:" + clientIp).run();
      // The professor resets it himself: a 6-digit code to the account's own email (the students' code limits).
      // A code that could not go out (limit reached, email busy, send failed) is told to the professor.
      if (codesOn) { let no = null; try { no = await issueEmailCode("reset:" + email, email, "reset"); } catch {} if (no) return no; }
      return json({ ok:true, email });   // the address the code went to (a slip in ".edu" corrected)
    }
    // Step 2: the emailed code + a new password. Signs in; old sessions and the Sync key end (as /changepw).
    if (p === "/forgot/reset" && request.method === "POST") {
      const email = eduFix(String(body.email||"").trim().toLowerCase()), pw = String(body.password||""), ecode = String(body.code||"").replace(/\D/g, "");
      if (pw.length < 8) return json({ error:"password must be at least 8 characters" }, 400);
      const dev = "reset:" + email;
      const row = await db.prepare("SELECT email, code_hash, expires, tries FROM email_codes WHERE device_id=?").bind(dev).first();
      const t = row ? await db.prepare("SELECT id, email, name FROM teachers WHERE email=?").bind(email).first() : null;
      if (!row || !t || row.email !== email || Number(row.expires) < Date.now()) return json({ error:"code_expired", message:"That code expired. Ask for a new one." }, 400);
      if (!sameHex(await sha256hex(enc.encode(dev + ":" + ecode)), row.code_hash)) {
        if (Number(row.tries) + 1 >= CODE_TRIES) { await db.prepare("DELETE FROM email_codes WHERE device_id=?").bind(dev).run(); return json({ error:"too_many_tries", message:"Too many wrong codes. Ask for a new one." }, 400); }
        await db.prepare("UPDATE email_codes SET tries=tries+1 WHERE device_id=?").bind(dev).run();
        return json({ error:"wrong_code", message:"Wrong code. Check your email and try again." }, 400);
      }
      const salt = rid(16), token = hex(crypto.getRandomValues(new Uint8Array(24)));
      const gating = await db.prepare("SELECT 1 FROM quizzes WHERE teacher_id=? AND gated=1 LIMIT 1").bind(t.id).first();
      await db.batch([
        db.prepare(`UPDATE teachers SET pw_hash=?, salt=?, token=?${gating ? ",sync_key_kept=1" : ",sync_key=NULL,sync_key_kept=0"} WHERE id=?`).bind(await hashPw(pw, salt, PEPPER), salt, token, t.id),
        db.prepare("DELETE FROM email_codes WHERE device_id=?").bind(dev),
        db.prepare("DELETE FROM events WHERE event='reset_request' AND " + RL_EV + " AND detail=?").bind(t.email),   // done: off the admin's "Password reset requests"
        db.prepare("DELETE FROM events WHERE event='login_fail' AND " + RL_EV + " AND substr(detail,1,?)=?").bind(t.email.length + 7, "login:" + t.email + ":")]);   // a fresh start for the new password
      return json({ token, email: t.email, name: t.name });
    }
    // Public: is this invite link valid? (lets the sign-up form open and prefill the email)
    if (p === "/invite-check") {
      const code = String(url.searchParams.get("code")||"").trim().toUpperCase();
      const inv = code ? await db.prepare("SELECT email,used_at,created_at FROM invites WHERE code=?").bind(code).first().catch(()=>null) : null;
      return json(inv && !inv.used_at && (inv.created_at == null || inv.created_at > inviteCutoff(env)) ? { ok:true, email: inv.email||null } : { ok:false });
    }
    if (p === "/me") {
      if (!me) return json({ error:"unauthorized" }, 401);
      if (!me.name && me.id !== "admin") { const n = await rosterName(me.email);
        if (n) { await db.prepare("UPDATE teachers SET name=? WHERE id=? AND TRIM(COALESCE(name,''))=''").bind(n, me.id).run(); me.name = n; } }
      if (me.trial && me.id !== "admin") { const end = termEndOf(curTerms()[0]);
        if (!me.active_until || me.active_until < end) { await db.prepare("UPDATE teachers SET active_until=? WHERE id=?").bind(end, me.id).run(); me.active_until = end; } }
      // A professor back from the card checkout: active the moment the card is charged (stripeSettle).
      if (!me.active && me.id !== "admin" && stripeOn()) { const pc = await db.prepare("SELECT code FROM pay_codes WHERE teacher_id=?").bind(me.id).first();
        if (pc && await stripeSettle(pc.code)) { const t2 = await db.prepare("SELECT active_until FROM teachers WHERE id=?").bind(me.id).first();
          me.active_until = t2?.active_until || null; me.active = !!me.active_until && me.active_until >= laToday(); } }
      return json({ email: me.email, name: me.name, admin: me.admin, verified: !!me.verified, active: me.active, active_until: me.active_until, ...(me.trial ? { trial: true, ...(isForever(env, me.email) ? { forever: true } : {}) } : {}), ...(me.admin ? { clock: await clockState() } : {}) });
    }
    if (p === "/logout" && request.method === "POST") {
      // Every real account (admins included) loses its session token; only the master key has no row.
      if (me && me.id !== "admin" && !viaSyncKey) await db.prepare("UPDATE teachers SET token=NULL WHERE id=?").bind(me.id).run();
      return json({ ok:true });
    }
    if (p === "/changepw" && request.method === "POST") {
      if (!me) return json({ error:"unauthorized" }, 401);
      if (me.id === "admin") return json({ error:"the master admin key has no stored password" }, 400);
      const cur = await db.prepare("SELECT pw_hash,salt FROM teachers WHERE id=?").bind(me.id).first();
      if (!cur || !(await checkPw(String(body.old_password||""), cur.salt, cur.pw_hash, PEPPER)).ok) return json({ error:"current password is wrong" }, 403);
      const pw = String(body.password||"");
      if (pw.length < 8) return json({ error:"password must be at least 8 characters" }, 400);
      const salt = rid(16), token = hex(crypto.getRandomValues(new Uint8Array(24)));
      // Like /reset: the Sync bookmark key dies with the old password -- except while a gate runs (the
      // gate's Sync tab must keep working); then it is cleared when the last gate stops (I-M2, I-M6).
      const gating = await db.prepare("SELECT 1 FROM quizzes WHERE teacher_id=? AND gated=1 LIMIT 1").bind(me.id).first();
      await db.batch([db.prepare(`UPDATE teachers SET pw_hash=?, salt=?, token=?${gating ? ",sync_key_kept=1" : ",sync_key=NULL,sync_key_kept=0"} WHERE id=?`).bind(await hashPw(pw,salt,PEPPER), salt, token, me.id),
        db.prepare("DELETE FROM events WHERE event='reset_request' AND " + RL_EV + " AND detail=?").bind(me.email)]);   // a reset request for this account is done
      return json({ ok:true, token, ...(gating ? { sync_key_kept: "a gate is running; the Sync bookmark keeps working until it stops" } : {}) });
    }
    // Admin only: list teachers / reset a teacher's password (no email service, so the
    // admin hands the new password to the teacher).
    if (p === "/teachers") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      // Set-up progress per professor (the dashboard's 3 steps): extension check-in, Brightspace classes (+ verified),
      // students emailed, protected exams.
      const r = await db.prepare("SELECT t.id,t.email,t.name,t.role,t.created_at,t.active_until,t.verified,t.ext_seen,(SELECT COUNT(*) FROM paid_sections ps WHERE ps.teacher_id=t.id AND ps.until>=?) AS paid_sections,(SELECT code FROM pay_codes pc WHERE pc.teacher_id=t.id) AS memo,(SELECT COUNT(*) FROM teacher_courses tc WHERE tc.teacher_id=t.id AND COALESCE(tc.in_sync,1)=1) AS classes,(SELECT MAX(tc.synced_at) FROM teacher_courses tc WHERE tc.teacher_id=t.id) AS synced_at,(SELECT MAX(ms.at) FROM teacher_courses tc JOIN mail_sent ms ON ms.ou=tc.ou WHERE tc.teacher_id=t.id AND ms.kind IN ('all','missing')) AS mailed_at,(SELECT COUNT(*) FROM quizzes q WHERE q.teacher_id=t.id) AS protected FROM teachers t ORDER BY t.created_at DESC").bind(laToday()).all();
      // free: "forever" (FREE_FOREVER), "trial" (FEE_EXEMPT) or "off" (PROF_FEE_OFF: nobody pays) -- such an account never needs a date to stay on.
      return json({ teachers: r.results.map(t => ({ ...t, free: isForever(env, t.email) ? "forever" : isExempt(env, t.email) ? "trial" : profFree(env) && t.role !== "admin" ? "off" : null })) });
    }
    // Admin only: turn a teacher on (after payment) until a date, or off.
    if (p === "/activate" && request.method === "POST") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      const email = String(body.email||"").trim().toLowerCase();
      const until = body.until ? String(body.until).trim() : null;   // "YYYY-MM-DD" or null = off
      if (until !== null && !isDate(until)) return json({ error:"until must be a date YYYY-MM-DD" }, 400);
      const r = await db.prepare(`UPDATE teachers SET active_until=?${until ? ",vouched=1" : ""} WHERE email=?`).bind(until, email).run();
      if (r.meta.changes && (!until || until < laToday())) {
        const tt = await db.prepare("SELECT id FROM teachers WHERE email=?").bind(email).first();
        if (tt) await releaseUnpaid({ id: tt.id, admin: false, active: false });
      }
      return r.meta.changes ? json({ email, active_until: until }) : json({ error:"no such professor" }, 404);
    }
    if (p === "/reset" && request.method === "POST") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      const email = String(body.email||"").trim().toLowerCase(), salt = rid(16), pw = body.password || ("LQ-"+rid(8));
      // The old Sync bookmark key dies with the old password (it is a login for the Sync endpoints).
      const gating = await db.prepare("SELECT 1 FROM quizzes q JOIN teachers t ON t.id=q.teacher_id WHERE t.email=? AND q.gated=1 LIMIT 1").bind(email).first();
      const r = await db.prepare(`UPDATE teachers SET pw_hash=?,salt=?,token=NULL${gating ? ",sync_key_kept=1" : ",sync_key=NULL,sync_key_kept=0"} WHERE email=?`).bind(await hashPw(pw,salt,PEPPER), salt, email).run();
      if (r.meta.changes) await db.batch([db.prepare("DELETE FROM events WHERE event='reset_request' AND " + RL_EV + " AND detail=?").bind(email),   // off the "Password reset requests" list
        db.prepare("DELETE FROM events WHERE event='login_fail' AND " + RL_EV + " AND substr(detail,1,?)=?").bind(email.length + 7, "login:" + email + ":")]);   // a fresh start for the new password
      return r.meta.changes ? json({ email, password: pw, ...(gating ? { sync_key_kept: "a gate is running; the Sync bookmark keeps working until it stops" } : {}) }) : json({ error:"no such professor" }, 404);
    }
    // Admin only: invite a teacher (one-time code; optional email lock; account active until a date).
    // Admin: LOCKqz emails the invite itself (HTML with buttons). body: { code } of a pending invite with an email.
    if (p === "/invite/send" && request.method === "POST") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      const inv = await db.prepare("SELECT code,email,used_at FROM invites WHERE code=?").bind(String(body.code||"")).first();
      if (!inv) return json({ error:"invite not found" }, 404);
      if (inv.used_at) return json({ error:"this invite was already used" }, 409);
      if (!inv.email) return json({ error:"this invite has no email; copy the link instead" }, 400);
      if (!mailOn(env)) return json({ error:"email is not set up" }, 503);
      // Greeting: the name typed on the admin page, else the name Brightspace has for this email (one read).
      let nm = String(body.name || "").trim();
      if (!nm) { const r = await db.prepare("SELECT name FROM roster WHERE email=? AND name IS NOT NULL LIMIT 1").bind(inv.email).first().catch(() => null); nm = r && r.name || ""; }
      const last = lastName(nm);   // "Bristow, Duke", "Dr. Duke Bristow, PhD" -> "Bristow"
      const m = MAIL.invite({ link: DASH_URL + "/?invite=" + inv.code, last, free: isExempt(env, inv.email), gate: gateRequired() });
      try { await mailOut(inv.email, m.subject, m.text, { html: m.html }, "essential"); } catch { return json({ error:"Could not send the email. Try again in a minute." }, 502); }
      return json({ ok:true, sent:inv.email });
    }
    if (p === "/invite" && request.method === "POST") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      const email = String(body.email||"").trim().toLowerCase() || null;
      if (!email) return json({ error:"Enter the professor's email. LOCKqz needs it to confirm they teach the class." }, 400);
      if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error:"enter a valid email" }, 400);
      // An existing account blocks a new invite -- unless nobody ever vouched for it (no invite) and it
      // never verified: that may be someone squatting the professor's email, and the invite reclaims it.
      if (email && await db.prepare("SELECT id FROM teachers WHERE email=? AND (role='admin' OR vouched=1 OR verified=1)").bind(email).first()) return json({ error:"that email already has an account" }, 409);
      const until = body.until ? String(body.until).trim() : null;
      if (until !== null && !isDate(until)) return json({ error:"until must be a date YYYY-MM-DD" }, 400);
      const code = rid(10);
      await db.prepare("INSERT INTO invites (code,email,active_until,created_at) VALUES (?,?,?,?)").bind(code, email, until, now()).run();
      return json({ code, email, active_until: until });
    }
    if (p === "/invites") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      // 'self-' rows only record a professor's own email confirmation (sign-up code or Google): not invites.
      const r = await db.prepare("SELECT code,email,active_until,created_at,used_at,used_by FROM invites WHERE code NOT LIKE 'self-%' ORDER BY created_at DESC LIMIT 100").all();
      return json({ invites: r.results });
    }
    if (p === "/uninvite" && request.method === "POST") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      const r = await db.prepare("DELETE FROM invites WHERE code=? AND used_at IS NULL").bind(String(body.code||"")).run();
      return r.meta.changes ? json({ ok:true }) : json({ error:"invite not found or already used" }, 404);
    }

    // Admin: a professor's sections + mark sections paid / unpaid (after the Venmo payment arrives).
    if (p === "/teacher-sections") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      const t = await db.prepare("SELECT id,email,name FROM teachers WHERE email=?").bind(String(url.searchParams.get("email")||"").toLowerCase()).first();
      if (!t) return json({ error:"no such professor" }, 404);
      const r = await sectionsFor(t.id, url.searchParams.get("name") || t.name);
      return json({ ...r, email: t.email, memo: await payCode(t.id), price: PRICE });
    }
    if (p === "/pay-sections" && request.method === "POST") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      const t = await db.prepare("SELECT id FROM teachers WHERE email=?").bind(String(body.email||"").trim().toLowerCase()).first();
      if (!t) return json({ error:"no such professor" }, 404);
      const term = String(body.term||""), until = String(body.until||"").trim();
      const secs = [...new Set((Array.isArray(body.sections) ? body.sections : []).map(String).filter(x => /^\d{5}$/.test(x)))].slice(0, 100);
      if (!/^\d{5}$/.test(term) || !secs.length) return json({ error:"bad term or sections" }, 400);
      if (!body.off && !isDate(until)) return json({ error:"bad until date" }, 400);
      const st = [];
      if (body.off) for (const part of chunk(secs, 97)) st.push(db.prepare(`DELETE FROM paid_sections WHERE teacher_id=? AND term=? AND section IN (${placeholders(part.length)})`).bind(t.id, term, ...part));
      else {
        const info = new Map();
        for (const part of chunk(secs, 98)) (await db.prepare(`SELECT section,course,first,last FROM usc_sections WHERE term=? AND section IN (${placeholders(part.length)})`).bind(term, ...part).all()).results.forEach(r => { if (!info.has(String(r.section))) info.set(String(r.section), r); });
        st.push(...multiInsert(db, "INSERT OR REPLACE INTO paid_sections (teacher_id,term,section,course,first,last,until,paid_at,via)", 9,
          secs.map(sec => { const r = info.get(sec); return [t.id, term, sec, r?.course||null, r?.first||null, r?.last||null, until, now(), String(body.via||"admin").slice(0,40)]; })));
      }
      await runBatches(db, st);
      if (body.off) await releaseUnpaid({ id: t.id, admin: false, active: false });
      return json({ ok: true, sections: secs, until: body.off ? null : until });
    }

    // ---- payments (public + Apps Script + admin) ----
    // /pay/status needs the code or this token from /pay/start (H10: nobody can look up whether an
    // arbitrary email paid or belongs to a professor).
    // Student account (download page gear icon -> Account). ops: send | code (sign in), then with the token:
    // status | renew {on} | remove {device_id} | receipts.
    if (p === "/account" && request.method === "POST") {
      const op = String(body.op || "");
      if (!acctSecret()) return json({ error: "off", message: "Accounts are not available right now." }, 503);
      if (op === "send" || op === "code") {
        const email = eduFix(String(body.email || "").trim().toLowerCase());
        if (!EMAIL_OK(email)) return json({ error: "bad_email", message: "Enter your school email." }, 400);
        if (!codesOn) return json({ error: "off", message: "Sign-in is not available right now." }, 503);
        const dev = "web:" + email;
        if (op === "send") return (await issueEmailCode(dev, email, true)) || json({ ok: true, sent: true, email, minutes: CODE_MS / 60000 });
        const row = await db.prepare("SELECT email, code_hash, expires, tries FROM email_codes WHERE device_id=?").bind(dev).first();
        if (!row || row.email !== email || Date.now() > Number(row.expires)) return json({ error: "expired", message: "That code expired. Send a new one." }, 400);
        const given = String(body.code || "").replace(/\D/g, "").slice(0, 6);
        if (!sameHex(await sha256hex(enc.encode(dev + ":" + given)), row.code_hash)) {
          // The 5th wrong try kills the code (same rule as the app's email codes).
          if (Number(row.tries) + 1 >= CODE_TRIES) { await db.prepare("DELETE FROM email_codes WHERE device_id=?").bind(dev).run(); return json({ error: "too_many_tries", message: "Too many wrong codes. Send a new one." }, 400); }
          await db.prepare("UPDATE email_codes SET tries=tries+1 WHERE device_id=?").bind(dev).run();
          return json({ error: "wrong_code", message: "Wrong code.", tries_left: CODE_TRIES - Number(row.tries) - 1 }, 400);
        }
        await db.prepare("DELETE FROM email_codes WHERE device_id=?").bind(dev).run();
        return json({ ok: true, email, token: await acctToken(email), days: ACCT_DAYS });
      }
      const email = await acctEmail(body.token);
      if (!email) return json({ error: "signed_out", message: "Sign in again." }, 401);
      const [cur, nxt] = curTerms();
      if (op === "status") {
        const st = await studentStatus(email), paid = await studentPaid(email);
        const upTerm = st.code && (ahead() || inGap()) && FULL(await paidSum(st.code, nxt), STUDENT_FEE) ? nxt : cur;
        const cr = await db.prepare("SELECT brand, last4, autorenew, pm, rterm, state, charge_on, amount, fail_msg FROM card_renew WHERE email=?").bind(email).first();
        let renew = null;
        if (cr && cr.pm) {
          const R = renewTarget(), live = cr.rterm === R && ["reminded", "failed", "pending"].includes(cr.state), nx = live ? { term: R, day: cr.charge_on } : nextRenewal(upTerm);
          renew = { on: Number(cr.autorenew) === 1, brand: cr.brand || "card", last4: cr.last4 || "", amount: ((live && cr.amount) || cardFullCents()) / 100,
                    next_term: termName(nx.term), next_day: nx.day, failed: live && cr.state === "failed" ? (cr.fail_msg || "declined") : null };
        }
        const devs = (await db.prepare("SELECT device_id, platform, version, installed_at, last_seen FROM devices WHERE student=? AND student_verified=1 AND COALESCE(revoked,0)=0 ORDER BY last_seen DESC, device_id LIMIT 10").bind(email).all()).results;
        return json({ email, required: feeOn(), paid, term: termName(paid ? upTerm : st.term), until: paid ? termEndOf(upTerm) : null, pay_url: paid ? null : await payLink(email),
          renew, devices: devs.map(d => ({ id: d.device_id, os: /win/i.test(String(d.platform || "")) ? "Windows" : /mac|darwin/i.test(String(d.platform || "")) ? "Mac" : /android/i.test(String(d.platform || "")) ? "Android" : /linux/i.test(String(d.platform || "")) ? "Linux" : "Computer", version: d.version || null, last_seen: d.last_seen || d.installed_at || null })) });
      }
      if (op === "renew") {
        const cr = await db.prepare("SELECT pm FROM card_renew WHERE email=?").bind(email).first();
        if (!cr || !cr.pm) return json({ error: "no_card", message: "Pay by card once to turn on auto-renew." }, 409);
        // Back on = a fresh start: re-armed for the next renewal.
        if (body.on) await db.prepare("UPDATE card_renew SET autorenew=1, rterm=NULL, state=NULL, tries=0, fail_day=NULL, fail_msg=NULL, updated_at=? WHERE email=? AND autorenew=0").bind(now(), email).run();
        else await db.prepare("UPDATE card_renew SET autorenew=0, updated_at=? WHERE email=?").bind(now(), email).run();
        return json({ ok: true, on: !!body.on });
      }
      // No "remove a computer" op (Anthony 27 Oct): the account page shows a student's computers but never
      // removes one. Removing is admin-only (email support@lockqz.com), as the too_many_devices message says.
      if (op === "receipts") {
        if (await db.prepare("SELECT 1 FROM events WHERE device_id=? AND quiz_id IS NULL AND event='receipts_sent' AND ts>?").bind("acct:" + email, new Date(Date.now() - 600000).toISOString()).first())
          return json({ ok: true, sent: true, again: true, to: email });   // once per 10 minutes
        const c = await db.prepare("SELECT code FROM pay_codes_students WHERE email=?").bind(email).first();
        const rows = c ? (await db.prepare("SELECT amount, via, term, received_at, matched FROM payments WHERE code=? AND COALESCE(matched,'')<>'review' ORDER BY received_at DESC LIMIT 50").bind(c.code).all()).results : [];
        const lines = rows.map(x => `${String(x.received_at || "").slice(0, 10)}  ${usd(Math.round(Number(x.amount) * 100))}  ${VIA_NAME[String(x.via || "").toLowerCase()] || "Zelle"}  ${x.term ? termName(x.term) : ""}${x.matched === "void" ? "  (refunded / cancelled)" : ""}`);
        const text = `LOCKqz receipts for ${email}${c ? ` (memo ${c.code})` : ""}\n\n` + (lines.length ? lines.join("\n") : "No payments yet.") + "\n\nQuestions: reply to this email.";
        try { await mailOut(email, "Your LOCKqz receipts", text, {}, "essential"); } catch { return json({ error: "send_failed", message: "Could not send the email. Try again in a minute." }, 502); }
        await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind("acct:" + email, email, null, "receipts_sent", String(rows.length), now()).run();
        return json({ ok: true, sent: true, to: email, count: rows.length });
      }
      return json({ error: "bad op" }, 400);
    }

    if (p === "/pay/start" && request.method === "POST") {
      const email = String(body.email||"").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error:"enter your school email" }, 400);
      // Per address and hour (each lookup hands out that email's memo code).
      if (!(await ipRoom("pay_open", IP_PAY_OPEN))) return json({ error:"too many requests — try again in an hour" }, 429);
      // No link token (someone typed an email): the pay page itself, at once, with no email to wait for - the memo
      // code, the prices and whether this term is paid. What only the email's owner may see or change (receipts,
      // renewal emails, the saved card, the devices) stays behind the owner's link: no token is handed out here.
      const mine = await payOk(email, body.t);
      if (!mine) {
        if (!feeOn()) return json({ required: false });
        if (await db.prepare("SELECT 1 FROM teachers WHERE email=? AND role<>'admin' AND (vouched=1 OR verified=1)").bind(email).first())
          return json({ professor: true, dashboard: DASH_URL, required: true });
        const paidT = await studentPaidNow(email);
        const inf = await payInfo(email, clientIp, !paidT);
        if (inf.limited) return json({ error:"too many requests — try again in an hour" }, 429);
        const sT = await studentStatus(email), [cT, nT] = curTerms();
        const upT = sT.code && (ahead() || inGap()) && FULL(await paidSum(sT.code, nT), STUDENT_FEE) ? nT : cT;
        // card_renew stays: a card paid from this page is saved and renews like any other, so its button says so.
        return json({ ...inf, url: PAY_URL, paid: paidT, required: true, term: sT.term, until: termEndOf(paidT ? upT : sT.term), received: sT.received, money: sT.money, limited: true });
      }
      const ro = await db.prepare("SELECT 1 FROM renew_optout WHERE email=?").bind(email).first().catch(() => null);
      // A professor's account (e.g. "Stop these emails" in his renewal email opens this page): professors pay on
      // their dashboard, never the student fee, so the student pay page is not shown for that email.
      if (await db.prepare("SELECT 1 FROM teachers WHERE email=? AND role<>'admin' AND (vouched=1 OR verified=1)").bind(email).first())
        return json({ professor: true, dashboard: DASH_URL, required: feeOn(), renew: !ro });
      const info = await payInfo(email, clientIp, !(await studentPaidNow(email)));
      if (info.limited) return json({ error:"too many requests — try again in an hour" }, 429);
      const stt = await studentStatus(email);
      // "Access until": for someone already paid, the last day of what they PAID (next term only when that one
      // is paid too); for someone about to pay, the last day of the term their payment will count for.
      const paidNow = await studentPaid(email), [curT, nxtT] = curTerms();
      const upTerm = stt.code && (ahead() || inGap()) && FULL(await paidSum(stt.code, nxtT), STUDENT_FEE) ? nxtT : curT;
      return json({ ...info, paid: paidNow, required: feeOn(), term: stt.term, until: termEndOf(paidNow ? upTerm : stt.term), received: stt.received, money: stt.money, token: await statusToken(email), renew: !ro,
        card_auto: !!(await db.prepare("SELECT 1 AS x FROM card_renew WHERE email=? AND autorenew=1 AND pm IS NOT NULL").bind(email).first()) });
    }
    if (p === "/pay/status") {
      const email = String(url.searchParams.get("email")||"").trim().toLowerCase();
      if (!email) return json({ error:"email required" }, 400);
      const stt = await studentStatus(email);
      const tok = String(url.searchParams.get("token")||""), code = String(url.searchParams.get("code")||"").trim().toUpperCase();
      if (!((tok && sameHex(tok, await statusToken(email))) || (code && stt.code && code === stt.code))) return json({ error:"code or token required (from /pay/start)" }, 403);
      // A card checkout paid a moment ago counts now (stripeSettle), so the totals are read again after it.
      const paidS = await studentPaid(email) || (!!stt.code && await stripeSettle(stt.code) && await studentPaid(email));
      const sN = await studentStatus(email);
      return json({ paid: paidS, required: feeOn(), received: sN.received, money: sN.money, amount: STUDENT_FEE, term: sN.term, ways: taxOn() ? waysFor("student", Math.max(0, STUDENT_FEE - sN.received)) : null });
    }
    // Student: start a Stripe Checkout (card or bank) for what is still due this term.
    if (p === "/pay/stripe" && request.method === "POST") {
      if (!stripeOn()) return json({ error:"Card payments are not on yet." }, 503);
      const email = String(body.email||"").trim().toLowerCase(), method = body.method === "bank" && stripeBank() ? "bank" : "card";
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error:"enter your school email" }, 400);
      const mineS = await payOk(email, body.t);   // paying needs no link; coming back with the owner's link does
      if (!(await ipRoom("pay_card", IP_PAY_CARD))) return json({ error:"too many requests — try again in an hour" }, 429);
      const code = await studentCode(email, clientIp);
      if (!code || typeof code === "object") return json({ error:"too many requests — try again in an hour" }, 429);
      if (await studentPaidNow(email)) return json({ error:"already paid", paid: true }, 409);
      const st = await studentStatus(email), due = Math.round(STUDENT_FEE * 100) - Math.round(st.received * 100);
      const r = await stripeCheckout({ kind: "student", method, code, email, term: st.term, dueC: due, back: mineS ? await payLink(email) : PAY_URL + "?email=" + encodeURIComponent(email) });
      return json(r, r.url ? 200 : r.processing ? 409 : 503);
    }
    // Stripe's webhook (signed). Paid checkouts are recorded like any other payment (txn = the
    // PaymentIntent, so the card "completed" and the bank "async succeeded" events count once);
    // refunds and disputes void the payment.
    if (p === "/pay/stripe/webhook" && request.method === "POST") {
      if (!stripeOn()) return json({ error:"off" }, 503);
      const text = new TextDecoder().decode(raw);
      if (!(await stripeVerified(request.headers.get("Stripe-Signature"), text))) return json({ error:"bad signature" }, 400);
      const ev = body, o = ev?.data?.object || {};
      if ((ev.type === "checkout.session.completed" || ev.type === "checkout.session.async_payment_succeeded") && sessionPaid(o))
        return json({ ok: true, result: await creditSession(o) });
      // A card renewal (off-session PaymentIntent from /pay/tick): credited here too, in case the tick never saw
      // Stripe's answer (same txn, so it counts once). Checkout's own PaymentIntents carry no renew mark.
      if (ev.type === "payment_intent.succeeded" && o.metadata?.renew === "1" && String(o.currency).toLowerCase() === "usd" && /^pi_/.test(String(o.id || ""))) {
        const code = String(o.metadata.code || ""), term = String(o.metadata.term || "");
        const res = await applyPayments([{ txn: "stripe:" + o.id, amount: Number(o.amount_received || o.amount) / 100, note: code, via: "stripe-card", payer: "", want_term: term }]);
        await db.prepare("UPDATE card_renew SET state='paid', pi=?, updated_at=? WHERE rterm=? AND email=(SELECT email FROM pay_codes_students WHERE code=?)").bind(String(o.id), now(), term, code).run();
        return json({ ok: true, result: res[0] });
      }
      // Cancelled money = no access: refunds, disputes (card chargebacks, bank-account returns) and failed payments.
      // Failed / cancelled attempts are never recorded (only payment_status "paid" is), and a PaymentIntent that
      // succeeded cannot fail later, so for a card a failure event is an attempt before the success (Stripe does
      // not deliver events in order). Refund / dispute arriving BEFORE the paid event leaves a
      // void tombstone, so the late "completed" event is a duplicate and never grants access.
      if (["charge.failed", "payment_intent.payment_failed", "payment_intent.canceled"].includes(ev.type)) {
        // Only a Stripe bank-account (ACH) payment can fail after it counted (a return); a card PaymentIntent that
        // succeeded never fails later, so a card failure is a stale earlier attempt.
        const pi = String(ev.type.startsWith("payment_intent.") ? o.id : o.payment_intent || "");
        const pr = pi ? await db.prepare("SELECT code FROM payments WHERE txn=? AND via='stripe-bank'").bind("stripe:" + pi).first() : null;
        if (pr) { await db.prepare("UPDATE payments SET matched='void' WHERE txn=?").bind("stripe:" + pi).run(); await unsettle(pr.code); }
        // A renewal that was still processing failed: marked like a declined charge (retried at most once a day).
        if (ev.type === "payment_intent.payment_failed" && o.metadata?.renew === "1")
          await db.prepare("UPDATE card_renew SET state='failed', tries=COALESCE(tries,0)+1, fail_day=?, fail_msg=?, updated_at=? WHERE state='pending' AND rterm=? AND email=(SELECT email FROM pay_codes_students WHERE code=?)")
            .bind(laToday(), String(o.last_payment_error?.message || "the card was declined").slice(0, 160), now(), String(o.metadata.term || ""), String(o.metadata.code || "")).run();
        return json({ ok: true, voided: !!pr });
      }
      if (["charge.refunded", "charge.dispute.created"].includes(ev.type)) {
        const pi = String(o.payment_intent || "");
        const pr = pi ? await db.prepare("SELECT code, amount, matched FROM payments WHERE txn=?").bind("stripe:" + pi).first() : null;
        // A PARTIAL refund (charge.refunded, refunded:false) gives back only part: the payment keeps what LOCKqz still
        // holds, and access stays only while that covers the fee (the pay page asks for the rest). A full refund or
        // a dispute voids it.
        const kept = ev.type === "charge.refunded" && o.refunded === false && Number(o.amount) > 0 && Number(o.amount_refunded) > 0
          ? Math.round(Number(o.amount) - Number(o.amount_refunded)) / 100 : 0;
        if (pr && kept > 0 && pr.matched !== "void") {
          await db.prepare("UPDATE payments SET amount=?, note=substr(COALESCE(note,'') || ' [partly refunded]', 1, 400) WHERE txn=? AND COALESCE(matched,'')<>'void'")
            .bind(Math.min(Number(pr.amount) || kept, kept), "stripe:" + pi).run();
          await unsettle(pr.code);
          return json({ ok: true, voided: false, kept });
        }
        if (pr) { await db.prepare("UPDATE payments SET matched='void' WHERE txn=?").bind("stripe:" + pi).run(); await unsettle(pr.code);
          // Money pulled back = no more automatic charges on that card (the student can turn it back on).
          if (isStu(pr.code)) await db.prepare("UPDATE card_renew SET autorenew=0, updated_at=? WHERE email=(SELECT email FROM pay_codes_students WHERE code=?)").bind(now(), pr.code).run(); }
        else if (pi) await db.prepare("INSERT OR IGNORE INTO payments (txn,code,amount,via,payer,note,term,received_at,matched) VALUES (?,NULL,0,'stripe-card','',?,NULL,?,'void')").bind("stripe:" + pi, ev.type, now()).run();
        return json({ ok: true, voided: !!pr });
      }
      return json({ ok: true, ignored: ev.type || null });
    }
    // Renewal: no card is stored (Venmo/Zelle can't be charged), so "auto-renew" = LOCKqz emails each
    // past payer a one-tap pay link before the next term, and access continues as soon as it's paid.
    // Anyone can turn those emails off (or back on) for their address.
    // Bank transfer (ACH / wire): emails the payer LOCKqz's bank details, the amount (income tax included)
    // and their memo at once. Called by the pay page, the professor dashboard, and the Gmail script (which
    // answers anyone who emails LOCKqz about a bank transfer). BANK_DETAILS = a Pages secret (several lines:
    // bank, account holder, routing, account number); until it is set, the payer is told the details follow
    // and the admin is emailed to send them.
    // Support form (lockqz.com/support): the message goes to LOCKqz's own inbox with Reply-To = the sender,
    // so it works for people with no mail app. Message text is never stored; one event row per message for limits.
    if (p === "/support" && request.method === "POST") {
      const email = String(body.email || "").trim().toLowerCase().slice(0, 200);
      const msg = String(body.message || "").replace(/\r/g, "").trim().slice(0, 5000);
      if (String(body.website || "").trim()) return json({ ok: true });   // bot trap (hidden field)
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Enter your email." }, 400);
      if (msg.length < 5) return json({ error: "Write your message." }, 400);
      const hr = new Date(Date.now() - 3600000).toISOString(), day = new Date(Date.now() - 86400000).toISOString(), SMAX = Number(env.SUPPORT_MAX_DAY || 60);
      // The limits are read, then this message takes its place (its event row) and they are read again counting only
      // the places taken before it, so messages sent at the same moment cannot pass them together. A message
      // refused then, or not sent, gives its place back.
      const used = async upTo => db.prepare("SELECT COALESCE(SUM(ts>? AND device_id=?),0) AS ip, COALESCE(SUM(ts>? AND student=?),0) AS me, COUNT(*) AS day FROM events WHERE event='support' AND ts>?" + (upTo ? " AND id<=?" : ""))
        .bind(hr, "ip:" + clientIp, hr, email, day, ...(upTo ? [upTo] : [])).first();
      const tooMany = (u, own) => Number(u.ip) - own >= IP_SUPPORT || Number(u.me) - own >= 5 ? "hour" : Number(u.day) - own >= SMAX ? "day" : "";
      const refuse = why => why === "hour" ? json({ error: "Too many messages. Try again in an hour." }, 429) : json({ error: "Too many messages today. Email support@lockqz.com." }, 429);
      let why = tooMany(await used(0), 0);
      if (why) return refuse(why);
      const mine = Number((await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?) RETURNING id").bind("ip:" + clientIp, email, null, "support", null, now()).first())?.id) || 0;
      const giveBack = () => db.prepare("DELETE FROM events WHERE id=? AND event='support'").bind(mine).run().catch(() => {});
      if ((why = tooMany(await used(mine), 1))) { await giveBack(); return refuse(why); }
      const to = String(env.SUPPORT_EMAIL || "lockqz.app@gmail.com");
      const name = String(body.name || "").replace(/[\r\n]/g, " ").trim().slice(0, 100);
      try { await mailOut(to, `LOCKqz support: ${name ? name + " · " : ""}${email}`, `From: ${name ? name + " <" + email + ">" : email}\n\n${msg}\n\n— Reply to this email to answer them.`, { replyTo: email, inbox: true }, "auto"); }
      catch (e) { await giveBack(); return json({ error: "Could not send. Email support@lockqz.com." }, e && e.budget ? 503 : 502); }
      return json({ ok: true });
    }
    if (p === "/pay/bank" && request.method === "POST") {
      const sec = await paySecret(), script = sec.length >= 16 && sameHex(String(request.headers.get("X-LOCKqz-Pay") || ""), sec);
      const email = String(body.email || "").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "enter your school email" }, 400);
      const hr = new Date(Date.now() - 3600000).toISOString(), ten = new Date(Date.now() - 600000).toISOString();
      if (!script && Number((await db.prepare("SELECT COUNT(*) AS n FROM events WHERE event='pay_bank' AND " + RL_EV + " AND ts>? AND device_id=?").bind(hr, "ip:" + clientIp).first()).n) >= IP_BANK)
        return json({ error: "too many requests — try again in an hour" }, 429);
      if (await db.prepare("SELECT 1 FROM events WHERE event='pay_bank' AND " + RL_EV + " AND student=? AND ts>?").bind(email, ten).first())
        return json({ ok: true, sent: true, to: email, again: true });   // one email per address per 10 minutes
      // Global cap per day: these emails share Gmail's ~500/day sending limit with the students' email codes,
      // so many IPs asking for bank details to random addresses must never stop students verifying before a quiz.
      if (!script && Number((await db.prepare("SELECT COUNT(*) AS n FROM events WHERE event='pay_bank' AND " + RL_EV + " AND ts>?").bind(new Date(Date.now() - 86400000).toISOString()).first()).n) >= Number(env.BANK_MAIL_DAILY_MAX || 60))
        return json({ error: "Too many requests today. Email " + (stuBank() || "support@lockqz.com") + " for the bank details." }, 429);
      const prof = await db.prepare("SELECT id FROM teachers WHERE lower(email)=?").bind(email).first();
      let kind = "student", code, left;
      if (prof) {
        kind = "professor"; code = await payCode(prof.id);
        const [cur, nxt] = curTerms(), sums = { [cur]: 0, [nxt]: 0 };
        for (const x of (await db.prepare(`SELECT term, COALESCE(SUM(${CREDIT()}),0) AS s FROM payments WHERE code=? AND term IN (?,?) AND ${COUNTS} GROUP BY term`).bind(code, cur, nxt).all()).results) sums[x.term] = Number(x.s);
        left = PRICE - sums[payTermFor(sums[cur], PRICE)];
      } else {
        // Students have no bank-transfer option (owner 8 Nov 2026): card, Venmo or Zelle only. The pay page never
        // offers it; this also answers the Gmail script's auto-reply and anyone posting here by hand.
        return json({ error: "Students pay by card, Venmo or Zelle at " + PAY_URL + " — there is no bank transfer option.", student: true }, 400);
      }
      // This request's place (its row) is taken, then the limits are read again counting only the places taken before
      // it, so requests at the same moment send one email per address and stay within the caps; a refused or unsent
      // one gives its place back (a retry after a failed send is not taken for "sent a minute ago").
      const mine = Number((await db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?) RETURNING id").bind("ip:" + (script ? "gmail" : clientIp), email, null, "pay_bank", kind, now()).first())?.id) || 0;
      const giveBack = () => db.prepare("DELETE FROM events WHERE id=? AND event='pay_bank'").bind(mine).run().catch(() => {});
      if (mine && await db.prepare("SELECT 1 FROM events WHERE event='pay_bank' AND " + RL_EV + " AND student=? AND ts>? AND id<?").bind(email, ten, mine).first()) {
        await giveBack(); return json({ ok: true, sent: true, to: email, again: true });
      }
      if (mine && !script && Number((await db.prepare("SELECT COUNT(*) AS n FROM events WHERE event='pay_bank' AND " + RL_EV + " AND ts>? AND device_id=? AND id<=?").bind(hr, "ip:" + clientIp, mine).first()).n) > IP_BANK) {
        await giveBack(); return json({ error: "too many requests — try again in an hour" }, 429);
      }
      if (mine && !script && Number((await db.prepare("SELECT COUNT(*) AS n FROM events WHERE event='pay_bank' AND " + RL_EV + " AND ts>? AND id<=?").bind(new Date(Date.now() - 86400000).toISOString(), mine).first()).n) > Number(env.BANK_MAIL_DAILY_MAX || 60)) {
        await giveBack(); return json({ error: "Too many requests today. Email " + (stuBank() || "support@lockqz.com") + " for the bank details." }, 429);
      }
      // Without the email's pay-link token the answer is the same whatever the email (never says "paid" or the balance).
      const seeAll = script || await payOk(email, body.t);
      if (!(left > 0.005)) return json(seeAll ? { ok: true, paid: true } : { ok: true, sent: true, to: email });
      const w = taxOn() ? waysFor(kind, left).bank : { total: Math.round(left * 100) / 100, base: Math.round(left * 100) / 100, tax: 0 };
      const m = n => "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const details = String(env.BANK_DETAILS || "").trim();
      const text = `LOCKqz — bank transfer (ACH or wire)\n\n`
        + `Amount: ${m(w.total)}\n`
        + `Memo / reference: ${code}\nPut ${code} in the memo, or LOCKqz can't tell the payment is yours.\n\n`
        + (details ? details + "\n\n" : "LOCKqz's bank account details follow in a separate email.\n\n")
        + `Access turns on by itself within a minute of the money arriving (ACH usually 1–3 business days, wire same day).\n`
        + (env.ZELLE_TO ? `Faster: Zelle ${m(taxOn() ? waysFor(kind, left).zelle.total : w.total)} to ${env.ZELLE_TO} with memo ${code}. It arrives in minutes.\n` : "")   // Zelle's own price (professors: lower than a bank transfer)
        + `\nQuestions: reply to this email.`;
      try { await mailOut(email, `LOCKqz bank transfer details · ${code}`, text, {}, "essential"); }
      catch (e) { await giveBack(); return json({ error: "Could not send the email. Try again in a minute." }, 502); }
      if (!details && env.ADMIN_EMAIL) try { await mailOut(String(env.ADMIN_EMAIL), `Send bank details: ${email} (${code})`, `${email} asked to pay ${m(w.total)} by bank transfer (memo ${code}).\nReply to them with LOCKqz's bank details.\nTo answer automatically: set the Pages secret BANK_DETAILS.`, { inbox: true }); } catch {}
      return json(seeAll ? { ok: true, sent: true, to: email, amount: w.total } : { ok: true, sent: true, to: email });
    }
    if (p === "/pay/renew" && request.method === "POST") {
      const email = String(body.email||"").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error:"bad email" }, 400);
      if (!(await payOk(email, body.t))) return json({ error:"Open the pay link LOCKqz emailed you." }, 403);
      if (body.on) await db.prepare("DELETE FROM renew_optout WHERE email=?").bind(email).run();
      else await db.prepare("INSERT OR IGNORE INTO renew_optout (email,at) VALUES (?,?)").bind(email, now()).run();
      return json({ ok:true, renew: !!body.on });
    }
    // Exam emails (27 Oct 2026), run by the Gmail script every ~10 min (POST /cron) and by /pay/tick:
    //  * 48 h and 3 h before each protected exam: the reminder to students who have not installed LOCKqz
    //    (unless the professor turned reminders off for that class: class_mail.reminders=0);
    //  * ~70 min before each protected exam whose professor's extension has not checked in for 6 h: one
    //    email to the professor ("open Chrome").
    // Pages Functions have no cron trigger, so an outside clock calls this (the Gmail script, $0).
    // One mail_sent row per exam per kind, ever; the daily cap keeps Gmail's 500/day safe.
    async function examMailTick() {
      const out = { reminders: 0, checkins: 0, installs: 0, skipped: 0 };
      if (!mailOn(env)) return { ...out, why: "mail off" };
      const nowMs = Date.now(), from = new Date(nowMs).toISOString(), to = new Date(nowMs + 49 * 3600000).toISOString();
      const rows = (await db.prepare(`SELECT q.ou AS ou, q.qi AS qi, b.name AS name, b.start_date AS start_date, tc.code AS code, tc.name AS course,
          t.id AS tid, t.email AS email, t.name AS tname, t.ext_seen AS ext_seen, (SELECT reminders FROM class_mail cm WHERE cm.ou=q.ou) AS reminders
        FROM quizzes q JOIN bs_quizzes b ON b.ou=q.ou AND b.qi=q.qi
        JOIN teacher_courses tc ON tc.ou=q.ou AND COALESCE(tc.in_sync,1)<>0
        JOIN teachers t ON t.id=tc.teacher_id AND (t.verified=1 OR t.role='admin')
        WHERE q.qi IS NOT NULL AND b.start_date>? AND b.start_date<? AND NOT EXISTS (SELECT 1 FROM course_off co WHERE co.ou=q.ou)
        ORDER BY b.start_date, t.role='admin' LIMIT 120`).bind(from, to).all()).results;
      const seenQ = new Set(), day = laToday();
      // ix:<teacher> rows: the "add LOCKqz to Chrome" email goes to a professor at most once a day (any exam).
      // Only the rows of the classes with an exam in the window (and the professors' once-a-day rows) are read,
      // through the table's key: the cost of a tick does not grow with the emails of past exams.
      const sentRows = [];
      if (rows.length) for (const part of chunk(["_prof", ...new Set(rows.map(r => String(r.ou)))], 90))
        sentRows.push(...(await db.prepare(`SELECT ou||'|'||kind AS k, at FROM mail_sent WHERE ou IN (${placeholders(part.length)}) AND ((kind LIKE 'r48:%' OR kind LIKE 'r3:%' OR kind LIKE 'ck:%') OR (kind LIKE 'ix:%' AND day=?))`).bind(...part, day).all()).results);
      const sent = new Set(sentRows.map(r => r.k));
      // Two exams of one class that start together (versions A / B, an extended-time copy): ONE reminder, not one
      // per exam. A class reminded (same kind: 2 days / 3 hours) in the last 3 hours is not reminded again.
      const classAt = new Map(), sentAt = new Map();   // sentAt: the LATEST time each reminder went out
      for (const r of sentRows) { const t = r.at ? Date.parse(r.at) : NaN; if (!isNaN(t)) sentAt.set(r.k, Math.max(sentAt.get(r.k) || 0, t)); }
      for (const r of sentRows) { const m = /^(.*)\|(r48|r3):/.exec(r.k), t = m && r.at ? Date.parse(r.at) : NaN; if (m && !isNaN(t)) classAt.set(m[1] + "|" + m[2], Math.max(classAt.get(m[1] + "|" + m[2]) || 0, t)); }
      // Workers Free allows 50 database calls per request. `work` counts the calls this loop has made (an estimate
      // for the helpers); past WORK_MAX the loop stops and the next tick (10 minutes later) carries on, soonest
      // exam first. Exams with nothing due cost no call: a professor's name and a class's recipients are read once
      // per tick and only when an email is really going out.
      let work = 0; const WORK_MAX = 16;
      // Reminders go only to the students of a class LOCKqz is on for, and never to a held professor's class before he
      // has emailed it himself (openSql; owner, 22 Nov 2026). One read for all of this tick's classes.
      const openSet = rows.length ? (work++, await openOus(rows.map(r => r.ou))) : new Set();
      const record = (ou, kind, n) => { work++; return db.prepare("INSERT INTO mail_sent (ou,kind,day,n,at) VALUES (?,?,?,?,?) ON CONFLICT(ou,kind,day) DO UPDATE SET n=n+excluded.n, at=excluded.at").bind(ou, kind, day, n, now()).run(); };
      const names = new Map(), recips = new Map();
      const nameOf = async r => { if (!names.has(r.tid)) { work += String(r.tname || "").trim() ? 0 : 1; names.set(r.tid, await profName(r.tname, r.email)); } return names.get(r.tid); };
      const recipientsOf = async ou => { if (!recips.has(ou)) { const sp = await classRecipients(ou, "split"); work += 4 + 2 * Math.ceil(sp.all.length / 90); recips.set(ou, sp); } return recips.get(ou); };
      const send = async (...a) => { work += 3; return mailOut(...a); };
      let sends = 0, noRoom = false;   // noRoom: today's automatic email budget is used up - no class list is read for nothing
      // Soonest exam first (ORDER BY start_date): when the automatic budget runs low, the most urgent mail goes.
      for (const r of rows) {
        const key = String(r.ou) + "-" + String(r.qi); if (seenQ.has(key)) continue; seenQ.add(key);   // one professor per exam (the first non-admin)
        if (sends >= 12 || work >= WORK_MAX) break;   // Workers subrequest / database budget per call; the next tick continues
        const lead = Date.parse(r.start_date) - nowMs; if (isNaN(lead) || lead <= 0) continue;
        const exam = String(r.name || "your exam").slice(0, 120);
        // To the professor first (one email; their whole class depends on it).
        // A professor who never added the extension: once a day while a protected exam is within 24 h.
        const ix = "ix:" + r.tid;
        if (!r.ext_seen && r.email && lead <= 24 * 3600000 && !sent.has("_prof|" + ix)) {
          sent.add("_prof|" + ix);
          const m = MAIL.install({ exam, when: inWords(lead), gate: gateRequired() });
          try { await send(r.email, m.subject, m.text, { html: m.html }, "auto"); sends++; out.installs++; await record("_prof", ix, 1); } catch { out.skipped++; }
        }
        // T-70: the extension has checked in before but not for 6 h (Chrome closed / computer asleep).
        // Only with REQUIRE_GATE: without it the exam needs nothing open on the professor's side.
        const ck = "ck:" + r.qi;
        if (gateRequired() && lead <= 70 * 60000 && !sent.has(r.ou + "|" + ck) && r.email && r.ext_seen && nowMs - Date.parse(r.ext_seen) > 6 * 3600000) {
          sent.add(r.ou + "|" + ck);
          const m = MAIL.checkin({ exam });
          try { await send(r.email, m.subject, m.text, { html: m.html }, "auto"); sends++; out.checkins++; await record(String(r.ou), ck, 1); } catch { out.skipped++; }
        }
        // Reminders to students who are not ready (2 days and 3 hours before), from the automatic budget:
        // not installed -> the install reminder; installed on a confirmed computer but fee unpaid -> the pay line.
        const kind = !openSet.has(String(r.ou)) ? null : lead <= 3 * 3600000 && remind3h(env) ? "r3:" + r.qi : lead <= 48 * 3600000 ? "r48:" + r.qi : null;
        const ckey = kind ? r.ou + "|" + kind.split(":")[0] : "";
        // The exam was moved later after its reminder went out (2-day one: by 6 h or more; 3-hour one: by 1 h or
        // more): that reminder was for the old date, so the new date gets its own.
        if (kind && sentAt.get(r.ou + "|" + kind) < Date.parse(r.start_date) - (kind.startsWith("r3:") ? 4 : 54) * 3600000) { sent.delete(r.ou + "|" + kind); sentAt.delete(r.ou + "|" + kind); }
        if (kind && Number(r.reminders ?? 1) !== 0 && !sent.has(r.ou + "|" + kind) && nowMs - (classAt.get(ckey) || 0) < 3 * 3600000) {
          sent.add(r.ou + "|" + kind); await record(String(r.ou), kind, 0);   // this class was just reminded for another exam
        } else if (kind && Number(r.reminders ?? 1) !== 0 && !sent.has(r.ou + "|" + kind)) {
          const sp = await recipientsOf(String(r.ou)), list = sp.missing, unp = new Set(sp.unpaid);
          if (!list.length) { sent.add(r.ou + "|" + kind); await record(String(r.ou), kind, 0); }
          else if (noRoom || !(work++, await mailRoom(list.length, "auto"))) { out.skipped++; noRoom = true; }   // not marked sent: a later tick retries if room frees up
          else {
            sent.add(r.ou + "|" + kind);
            const prof = await nameOf(r), last = lastName(prof) || prof;
            const base = { course: r.course, code: r.code, prof, last, exam, when: inWords(lead), start_date: r.start_date, fee: stuFee() };
            let done = 0;
            try { for (const [grp, m] of [[list.filter(e => !unp.has(e)), MAIL.reminder(base)], [sp.unpaid, MAIL.reminder({ ...base, unpaid: true })]])
                for (const part of chunk(grp, MAIL_BATCH)) { await send(part, m.subject, m.text, { html: m.html, replyTo: r.email }, "auto"); sends++; done += part.length; } } catch { out.skipped++; }
            out.reminders += done; if (done) { await record(String(r.ou), kind, done); classAt.set(ckey, nowMs); }
          }
        }
      }
      return out;
    }
    if (p === "/cron" && request.method === "POST") {
      const secret = await paySecret();
      if (secret.length < 16 || !sameHex(String(request.headers.get("X-LOCKqz-Pay") || ""), secret)) return json({ error:"unauthorized" }, 401);   // constant-time
      await clockMark("cron");
      let r; try { r = await examMailTick(); } catch (e) { r = { error: String(e && e.message || e).slice(0, 120) }; }
      return json({ ok: true, exams: r });
    }
    // Called by the Gmail script about once an hour: sends due renewal emails, a few per call.
    if (p === "/pay/tick" && request.method === "POST") {
      const secret = await paySecret();
      if (secret.length < 16 || !sameHex(String(request.headers.get("X-LOCKqz-Pay") || ""), secret)) return json({ error:"unauthorized" }, 401);   // constant-time
      await clockMark("tick");
      // Money first: card renewals, then renewal emails, then pay reminders. The exam emails also run every 10
      // minutes from /cron, so here they only use what is left of this call's budget (Workers Free: 50 subrequests
      // and 50 database calls per call).
      let card; try { card = await cardRenewTick(); } catch (e) { card = { error: String(e && e.message || e).slice(0, 120) }; }
      // One kind of work per call (each fits the budget by itself): cards, else renewal emails, else pay reminders.
      if (Number(card && card.sub) > 0) return json({ sent: 0, why: "card renewals busy", card });
      const renew = await renewalTick();
      let nudge; try { nudge = Number(renew.sent) > 0 ? { sent: 0, why: "renewals busy" } : await payNudgeTick(); } catch (e) { nudge = { error: String(e && e.message || e).slice(0, 120) }; }
      let exams; if (Number(renew.sent) > 0 || Number(nudge && nudge.sent) > 0 || Number(card && card.sub) > 0) exams = { why: "left to /cron" };
      else try { exams = await examMailTick(); } catch (e) { exams = { error: String(e && e.message || e).slice(0, 120) }; }
      return json({ ...renew, card, exams, nudge });
    }
    if (p === "/pay/notify" && request.method === "POST") {
      const secret = await paySecret();
      const got = String(request.headers.get("X-LOCKqz-Pay") || "");
      if (secret.length < 16 || !sameHex(got, secret)) return json({ error:"unauthorized" }, 401);   // constant-time
      const list = (Array.isArray(body.payments) ? body.payments.slice(0, 100) : [body]).map(x => x && typeof x === "object" ? { ...x, want_term: null } : x);
      return json({ results: await applyPayments(list) });
    }
    if (p === "/payments") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      const r = await db.prepare("SELECT p.txn,p.code,p.amount,p.via,p.payer,p.note,p.term,p.received_at,p.matched,COALESCE(s.email,t.email) AS who FROM payments p LEFT JOIN pay_codes_students s ON s.code=p.code LEFT JOIN pay_codes pc ON pc.code=p.code LEFT JOIN teachers t ON t.id=pc.teacher_id ORDER BY p.received_at DESC LIMIT 300").all();
      // fee_paid: what a student actually pays (Zelle, card); fee is the base the credit factors count against.
      return json({ payments: r.results.map(x => ({ ...x, review: x.matched === "review", void: x.matched === "void" })), fee_on: feeOn(), fee: STUDENT_FEE, fee_paid: { zelle: totalOf("student", "zelle"), card: totalOf("student", "card") }, clock: await clockState(), fee_from: env.STUDENT_FEE_FROM || null, script_key: await paySecret() });
    }
    // Admin: put any payment on a code (an email = that student's code); also clears void/review.
    // Optional amount for a review row whose amount the script could not read.
    if (p === "/pay-assign" && request.method === "POST") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      const txn = String(body.txn||""); let code = String(body.code||"").trim().toUpperCase();
      if (/@/.test(code)) code = await studentCode(code.toLowerCase());
      if (!txn || !/^LQS?[A-Z0-9]{5}$/.test(code||"")) return json({ error:"bad txn or code" }, 400);
      const pr = await db.prepare("SELECT term, code, matched FROM payments WHERE txn=?").bind(txn).first();
      if (!pr) return json({ error:"no such payment" }, 404);
      // A no-memo / review row was stored under the current term without a code: put it on the term a payment
      // with this code would count for now (else a gap-time Zelle credits the term that just ended).
      if (!pr.code || pr.matched === "review") { const [cur] = curTerms(); pr.term = payTermFor(await paidSum(code, cur), /^LQS[A-Z0-9]{5}$/.test(code) ? STUDENT_FEE : PRICE); }
      const amt = body.amount != null && body.amount !== "" ? Number(body.amount) : null;
      if (amt !== null && !(amt > 0 && amt <= 100000)) return json({ error:"bad amount" }, 400);
      await db.prepare(`UPDATE payments SET code=?, term=?, matched=NULL${amt !== null ? ", amount=?" : ""} WHERE txn=?`).bind(...(amt !== null ? [code, pr.term, amt, txn] : [code, pr.term, txn])).run();
      if (pr.code && pr.code !== code) await unsettle(pr.code);   // moved off another professor: the activation that payment gave him goes with it
      return json({ ok:true, was: pr.code || null, ...(await settle(code, pr.term)) });
    }
    // Admin: void a payment (refunded, duplicate, wrong alert). It stops counting at once for students;
    // a professor's activation date is left for the admin to change (Professors -> Activate).
    if (p === "/pay-void" && request.method === "POST") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      const txn = String(body.txn||"");
      const pr = await db.prepare("SELECT term, code FROM payments WHERE txn=?").bind(txn).first();
      if (!pr) return json({ error:"no such payment" }, 404);
      await db.prepare("UPDATE payments SET matched='void' WHERE txn=?").bind(txn).run();
      await unsettle(pr.code);
      return json({ ok:true, txn, code: pr.code || null, total: pr.code ? await paidSum(pr.code, pr.term) : 0 });
    }
    // Admin: professor password-reset requests (made on the sign-in page), newest first.
    if (p === "/reset-requests") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      const r = await db.prepare("SELECT e.detail AS email, MAX(e.ts) AS at, COUNT(*) AS n, t.name AS name FROM events e LEFT JOIN teachers t ON t.email=e.detail WHERE e.event='reset_request' AND e." + RL_EV + " AND e.ts>? GROUP BY e.detail ORDER BY at DESC LIMIT 100")
        .bind(new Date(Date.now() - 30 * 86400000).toISOString()).all();
      return json({ requests: r.results });
    }
    // Admin: delete everything LOCKqz holds about one student (H15), and keep their class-list rows from
    // being imported again by the next Sync. Payment rows stay (money records) without name or memo.
    if (p === "/forget" && request.method === "POST") {
      if (!me?.admin) return json({ error:"admin only" }, 403);
      const email = String(body.email||"").trim().toLowerCase();
      if (!EMAIL_OK(email)) return json({ error:"enter the student's email" }, 400);
      if (await db.prepare("SELECT 1 FROM teachers WHERE email=?").bind(email).first()) return json({ error:"that is a professor account" }, 409);
      const devIds = (await db.prepare("SELECT device_id FROM devices WHERE student=? OR lower(student)=?").bind(email, email).all()).results.map(r => r.device_id);
      const ros = (await db.prepare("SELECT ou, user_id FROM roster WHERE email=?").bind(email).all()).results;
      const pc = await db.prepare("SELECT code FROM pay_codes_students WHERE email=?").bind(email).first();
      const card = await db.prepare("SELECT pm FROM card_renew WHERE email=?").bind(email).first().catch(() => null);
      const st = [];
      for (const part of chunk(devIds, 99)) {
        const ph = placeholders(part.length);
        st.push(db.prepare(`DELETE FROM events WHERE device_id IN (${ph})`).bind(...part), db.prepare(`DELETE FROM locks WHERE device_id IN (${ph})`).bind(...part),
                db.prepare(`DELETE FROM email_codes WHERE device_id IN (${ph})`).bind(...part), db.prepare(`DELETE FROM devices WHERE device_id IN (${ph})`).bind(...part));
      }
      st.push(db.prepare("DELETE FROM events WHERE student=? AND event IN ('code_sent','code_send_failed','email_verified') AND " + RL_EV + "").bind(email));
      for (const r of ros) st.push(db.prepare("DELETE FROM submissions WHERE ou=? AND user_id=?").bind(r.ou, r.user_id));
      st.push(db.prepare("DELETE FROM roster WHERE email=?").bind(email), db.prepare("DELETE FROM email_codes WHERE email=?").bind(email));
      // Their courses' class-list snapshots (roster_snap) no longer match: the next Sync rebuilds them.
      const fOus = [...new Set(ros.map(r => String(r.ou)))];
      if (fOus.length) st.push(db.prepare("DELETE FROM roster_snap WHERE ou IN (SELECT value FROM json_each(?))").bind(JSON.stringify(fOus)));
      if (pc) st.push(db.prepare("UPDATE payments SET payer=NULL, note=NULL WHERE code=?").bind(pc.code), db.prepare("DELETE FROM pay_codes_students WHERE email=?").bind(email));
      st.push(db.prepare("DELETE FROM pay_names WHERE email=?").bind(email));
      // Everything else kept per email: the saved card and its semester renewals (never charged again),
      // renewal / pay reminder records, a professor's assistive-tool allowance or let-in, Google set-up links.
      // ... and an unused invitation sent to that address.
      for (const t of ["card_renew", "renew_optout", "renew_sent", "pay_nudge", "assist", "letin", "gsign", "invites"]) st.push(db.prepare(`DELETE FROM ${t} WHERE email=?`).bind(email));
      st.push(db.prepare("INSERT OR REPLACE INTO forgotten (email, at) VALUES (?,?)").bind(email, now()));
      await runBatches(db, st);
      // The card saved at Stripe for the renewals is taken off too (Stripe keeps the payment records it must).
      if (card && card.pm && stripeOn()) await stripeApi("payment_methods/" + encodeURIComponent(card.pm) + "/detach", new URLSearchParams()).catch(() => {});
      return json({ ok:true, email, devices: devIds.length, roster_rows: ros.length });
    }

    // ---- teacher endpoints (need a logged-in teacher or the admin key) ----
    if (!teacher()) return json({ error: "unauthorized" }, 401);

    if ((p === "/quiz" || p === "/course" || p === "/protect" || p === "/class" || p === "/gate") && request.method === "POST" && !me.admin && !me.verified)
      return json({ error: "Brightspace does not list you as this class's instructor yet. Open Brightspace in Chrome: LOCKqz checks by itself." }, 403);
    // PAID ONLY: verification proves you are a professor; only the admin's Activate (after payment)
    // turns the tool on. Nothing that protects, gates or rotates a quiz works for an unpaid account.
    if ((p === "/quiz" || p === "/course" || ((p === "/protect" || p === "/class") && body.on) || (p === "/gate" && body.on) || p === "/rotating") && request.method === "POST") {
      const u = String(body.url||"");
      const payOu = p === "/quiz" ? ids(u).ou : p === "/course" ? (u.match(/ou=(\d+)/) || u.match(/\/home\/(\d+)/) || u.match(/\/(\d+)(?:\/|$)/) || [])[1] : String(body.ou||"");
      if (!(await paidOu(payOu))) return json({ error: `Not active. LOCKqz turns on after payment ($${totalOf("professor", "zelle").toLocaleString("en-US")} per semester).` }, 402);
    }

    // The professor's own USC sections this semester (public Schedule of Classes), what is paid, and
    // how to pay: Venmo $1,000 per section with the memo code. Optional ?name= when the name differs.
    if (p === "/my-sections") {
      const nm = url.searchParams.get("name");
      if (nm && splitName(nm)) await db.prepare("UPDATE teachers SET name=? WHERE id=?").bind(String(nm).trim().slice(0,80), me.id).run();
      const r = await sectionsFor(me.id, nm || me.name);
      const memo = await payCode(me.id), [cur, nxt] = curTerms(), sums = { [cur]: 0, [nxt]: 0 }, paidMoney = { [cur]: 0, [nxt]: 0 };
      for (const x of (await db.prepare(`SELECT term, COALESCE(SUM(${CREDIT()}),0) AS s, COALESCE(SUM(amount),0) AS m FROM payments WHERE code=? AND term IN (?,?) AND ${COUNTS} GROUP BY term`).bind(memo, cur, nxt).all()).results) { sums[x.term] = Number(x.s); paidMoney[x.term] = Number(x.m); }
      const payTerm = payTermFor(sums[cur], PRICE);   // H14: partial payments add up per term
      const dueC = Math.round(PRICE * 100) - Math.round(sums[payTerm] * 100);
      return json({ ...r, price: PRICE, venmo: (env.VENMO_HANDLE || "").replace(/^@/, "") || null, zelle: env.ZELLE_TO || null, invoice: env.INVOICE_EMAIL || env.ADMIN_EMAIL || null, po: null /* no purchase orders (owner 8 Nov 2026) */, stripe: me.active ? null : stripeInfo("professor", dueC), memo, all_active: !!me.active, received: sums[payTerm], pay_term: payTerm, money: paidMoney[payTerm], tax: taxInfo(), ways: taxOn() ? waysFor("professor", Math.max(0, PRICE - sums[payTerm])) : null });
    }
    // Professor: Stripe Checkout (card or bank) for what is still due this term.
    if (p === "/pay/stripe-prof" && request.method === "POST") {
      if (me.admin || me.active) return json({ error:"already active" }, 409);
      if (!stripeOn()) return json({ error:"Card payments are not on yet." }, 503);
      const memo = await payCode(me.id), [cur, nxt] = curTerms(), sums = { [cur]: 0, [nxt]: 0 };
      for (const x of (await db.prepare(`SELECT term, COALESCE(SUM(${CREDIT()}),0) AS s FROM payments WHERE code=? AND term IN (?,?) AND ${COUNTS} GROUP BY term`).bind(memo, cur, nxt).all()).results) sums[x.term] = Number(x.s);
      const term = payTermFor(sums[cur], PRICE), dueC = Math.round(PRICE * 100) - Math.round(sums[term] * 100);
      if (dueC <= 0) return json({ error:"already paid" }, 409);
      const back = /^https:\/\/([a-z0-9-]+\.)*lockqz\.(pages\.dev|com)\/[^\s]*$/i.test(String(body.back||"")) ? String(body.back) : DASH_URL + "/";
      const r = await stripeCheckout({ kind: "professor", method: body.method === "bank" && stripeBank() ? "bank" : "card", code: memo, email: me.email, term, dueC, back });
      return json(r, r.url ? 200 : r.processing ? 409 : 503);
    }
    if (p === "/quiz" && request.method === "POST") {
      const { qi, ou } = ids(String(body.url||""));
      if (!/^\d+$/.test(String(ou||"")) || !/^\d+$/.test(String(qi||""))) return json({ error:"could not find ou= and qi= in that link" }, 400);
      if (!me.admin && !(await trustedInstructor(ou))) return json({ error:"Only the professor of this course can add its quizzes." }, 403);
      const lock_id = `${ou}-${qi}`;
      const dupe = await db.prepare("SELECT quiz_id,title,password,teacher_id FROM quizzes WHERE ou=? AND qi=?").bind(ou, qi).first();
      if (dupe && dupe.teacher_id !== me.id && !me.admin) return json({ error:"that quiz is already managed by another professor" }, 409);
      // One quiz = one row = one password (UNIQUE(ou,qi), migrate_020). Adding it again returns it as is.
      if (dupe) return json({ quiz_id: dupe.quiz_id, password: dupe.password, qi, lock_id, tag: `[LOCKqz] ${dupe.title||dupe.quiz_id}`, existing: true });
      // The professor added it back by hand: auto-protect may manage it again.
      await db.prepare("DELETE FROM lockqz_off WHERE ou=? AND qi=?").bind(ou, qi).run();
      await db.prepare("DELETE FROM pending_clear WHERE ou=? AND qi=?").bind(ou, qi).run();
      const quiz_id = rid(8);   // never the caller's: a chosen id could collide with (or probe) another row
      const password = "LQ-" + rid(8);
      await db.prepare("INSERT INTO quizzes (quiz_id,title,url,password,created_at,qi,teacher_id,lock_id,ou) VALUES (?,?,?,?,?,?,?,?,?)")
        .bind(quiz_id, str(body.title), str(body.url, 1000), password, now(), qi, me.id, lock_id, ou).run();
      return json({ quiz_id, password, qi, lock_id, tag: `[LOCKqz] ${str(body.title)||quiz_id}` });
    }
    if (p === "/quizzes") {
      const m = mine();
      const r = await db.prepare(`SELECT quiz_id,title,url,password,created_at,qi,lock_id,teacher_id,ou FROM quizzes WHERE ${m.sql} ORDER BY created_at DESC`).bind(...m.args).all();
      // A quiz's live password only for courses the caller instructs NOW (a removed co-instructor keeps the
      // row, so they can still remove it, but not the password students type).
      const okQ = await trustedOus(r.results.map(x => String(x.ou || "")));
      return json({ quizzes: r.results.map(x => okQ.has(String(x.ou || "")) ? x : { ...x, password: null }) });
    }
    // Retired (26 Oct 2026): a course-wide static password bypassed the gate and the 5-minute rotation.
    // No page uses it (the dashboard and Sync protect each quiz); old rows are listed/removable below.
    if (p === "/course" && request.method === "POST")
      return json({ error: "Course-wide passwords are retired. Run LOCKqz Sync: every quiz is protected by itself." }, 410);
    if (p === "/courses") {
      const m = mine();
      const r = await db.prepare(`SELECT ou,title,password,created_at,teacher_id FROM courses WHERE ${m.sql} ORDER BY created_at DESC`).bind(...m.args).all();
      const okC = await trustedOus(r.results.map(x => String(x.ou || "")));
      return json({ courses: r.results.map(x => okC.has(String(x.ou || "")) ? x : { ...x, password: null }) });
    }
    if (p === "/delete" && request.method === "POST") {
      const m = mine();
      let gone = 0;
      if (body.quiz_id) {
        const q = await db.prepare(`SELECT ou,qi,password FROM quizzes WHERE quiz_id=? AND ${m.sql}`).bind(String(body.quiz_id), ...m.args).first();
        if (q) {
          if (q.ou && q.qi) {
            await db.prepare("INSERT OR REPLACE INTO pending_clear (ou,qi,password) VALUES (?,?,?)").bind(String(q.ou), String(q.qi), q.password).run();
            // Removed on purpose: the next Sync's auto-protect must not quietly put it back.
            await db.prepare("INSERT OR REPLACE INTO lockqz_off (ou,qi,teacher_id,at) VALUES (?,?,?,?)").bind(String(q.ou), String(q.qi), me.id, now()).run();
          }
          gone += (await db.prepare("DELETE FROM quizzes WHERE quiz_id=?").bind(String(body.quiz_id)).run()).meta.changes;
        }
      }
      if (body.ou) gone += (await db.prepare(`DELETE FROM courses WHERE ou=? AND ${m.sql}`).bind(String(body.ou), ...m.args).run()).meta.changes;
      return gone ? json({ ok:true }) : json({ error:"nothing to remove (not found, or not yours)" }, 404);
    }

    // ---------- Brightspace connector: runs on the teacher's own Brightspace login (LOCKqz Sync bookmark) ----------
    if (p === "/synckey") {
      if (me.id === "admin") return json({ error:"log in with your professor account" }, 400);
      let k = (await db.prepare("SELECT sync_key FROM teachers WHERE id=?").bind(me.id).first())?.sync_key;
      if (!k || request.method === "POST") {
        k = "lqs_" + hex(crypto.getRandomValues(new Uint8Array(20)));
        await db.prepare("UPDATE teachers SET sync_key=?, sync_key_kept=0 WHERE id=?").bind(k, me.id).run();
      }
      return json({ key: k });
    }
    if (p === "/sync" && request.method === "POST") {
      // D1 budget (Free plan: 50 queries per request, a db.batch = 1; 100k rows written per day): every
      // per-course lookup is ONE query for all courses, writes go out in batches, and only rows that
      // actually changed are written -- a repeat sync with nothing new writes ~0 rows.
      // C10 (USC first): only this server's Brightspace (old Sync bookmarks send no host: allowed).
      const host = String(body.host || "").trim().toLowerCase();
      if (host && !bsHosts(env).includes(host)) return json({ error: "LOCKqz is not set up for this school yet.", reason: "other_school" }, 403);
      const t = now(), myEmail = EMAIL;
      const byOu = new Map();
      for (const c of (Array.isArray(body.courses) ? body.courses : []).slice(0, 80)) {
        const ou = String(c && c.ou || ""); if (/^\d+$/.test(ou) && !byOu.has(ou)) byOu.set(ou, c);
      }
      const ous = [...byOu.keys()];
      // The caller's own Brightspace id: bound ONCE, and only to the id a TRUSTED roster (admin- or
      // verified-professor-synced) already lists for this account's email -- a browser-sent id alone
      // proves nothing. After that it never changes.
      const whoId = body.whoami && body.whoami.id != null && /^[A-Za-z0-9_-]{1,64}$/.test(String(body.whoami.id)) ? String(body.whoami.id) : null;
      if (whoId && !me.admin && !me.bs_user_id) {
        const b = await db.prepare(`UPDATE teachers SET bs_user_id=? WHERE id=? AND (bs_user_id IS NULL OR bs_user_id='') AND EXISTS (SELECT 1 FROM roster r WHERE r.email=? AND r.user_id=? AND ${TRUSTED_TC})`)
          .bind(whoId, me.id, myEmail, whoId).run();
        if (b.meta.changes) me.bs_user_id = whoId;
      }
      const whoName = body.whoami && typeof body.whoami.name === "string" ? body.whoami.name.trim().slice(0, 100) : "";
      // Brightspace's own name for a professor who never typed one (a confirmed email; not another Brightspace id's).
      if (!me.name && !me.admin && whoName && me.vouched && (!me.bs_user_id || me.bs_user_id === whoId)) {
        await db.prepare("UPDATE teachers SET name=? WHERE id=? AND TRIM(COALESCE(name,''))=''").bind(whoName, me.id).run(); me.name = whoName; }
      // C4: roles. A course whose LIS roles (Access.LISRoles) name the caller Instructor marks the
      // caller's own class-list row as instructor; TeachingAssistant never does. A user with no role
      // name but the role_id Brightspace gives its learners is a learner.
      // Only the course's own (context) role counts, as the Sync reads it (sync.js LIS_STAFF): an institution-wide role
      // (urn:lti:instrole:..., .../lis/v2/institution/person#Instructor) says nothing about this class.
      const LIS_INSTR = r => /^(?:urn:lti:role:ims\/lis\/|http:\/\/purl\.imsglobal\.org\/vocab\/lis\/v2\/membership#)?Instructor$/i.test(String(r).trim());
      for (const c of byOu.values()) {
        const lis = Array.isArray(c.lis_roles) ? c.lis_roles.map(String).slice(0, 20) : [];
        c._lisInstr = lis.some(LIS_INSTR);
        if (!Array.isArray(c.classlist)) continue;
        const learnerIds = new Set(c.classlist.filter(x => x && /learner|student/i.test(String(x.role||"")) && x.role_id != null).map(x => String(x.role_id)));
        for (const x of c.classlist) {
          if (!x || typeof x !== "object") continue;
          if (!String(x.role||"").trim() && x.role_id != null && learnerIds.has(String(x.role_id))) x.role = "Student";
          // A class-list role name that says what the caller is (a teaching assistant, a grader, a course builder ...) is
          // kept: only an unusual name for the class's own instructor (e.g. "Course Coordinator") is read through LIS.
          if (c._lisInstr && whoId && String(x.id ?? "") === whoId && !INSTR_RE.test(String(x.role||"")) && !NOT_PROF_RE.test(String(x.role||""))) x.role = (String(x.role||"").trim() + " (Instructor)").trim();
        }
      }
      // Trust the roster, not the browser. You may write a course if you are its trusted instructor, or
      // nobody trusted OWNS it (an admin, or a verified professor who is Instructor on it). An unverified
      // account may only seed a course no admin/verified account has synced at all -- so a student can
      // never wipe or fake a real class. Seeding grants no power until a trusted instructor syncs it.
      const trusted0 = await trustedOus(ous);
      const info = me.admin ? {} : await ownerInfo(ous.filter(o => !trusted0.has(o)));
      const A = ous.filter(o => me.admin || trusted0.has(o) || (!info[o]?.owned && (me.verified || !info[o]?.trusted)));
      // H4 (FERPA): an account nobody vouched for stores NO class list or quiz rows at all -- its seed is
      // only the course name. Class lists from vouched accounts are readable only by trusted instructors.
      const canStore = me.admin || me.vouched;
      const withRoster = canStore ? A.filter(o => Array.isArray(byOu.get(o).classlist)) : [], withQuiz = canStore ? A.filter(o => Array.isArray(byOu.get(o).quizzes)) : [];
      const sel = async (sql, list, extra = []) => {
        const out = [];
        for (const part of chunk(list, 99 - extra.length)) out.push(...(await db.prepare(sql.replace("%IN%", placeholders(part.length))).bind(...extra, ...part).all()).results);
        return out;
      };
      const oldTc = new Map((A.length ? await sel("SELECT ou,name,code,role,synced_at,in_sync FROM teacher_courses WHERE teacher_id=? AND ou IN (%IN%)", A, [me.id]) : []).map(r => [String(r.ou), r]));
      // H15: students deleted on request are never imported again (until they confirm their email again).
      const forgotten = withRoster.length ? new Set((await db.prepare("SELECT email FROM forgotten").all().catch(() => ({ results: [] }))).results.map(r => r.email)) : new Set();
      // Each class list as it would be stored (deduped, forgotten students left out), and its hash. A
      // course whose hash equals the one saved with its roster_snap row is stored exactly like that
      // already (every other roster writer deletes that row), so its class list is not read again.
      let selfInstr = false;     // I-B1: this sync's class lists name the caller (email + own id) Instructor
      const norm = new Map();
      for (const ou of withRoster) {
        const keep = new Set(), list = [];
        for (const s of byOu.get(ou).classlist.slice(0, 3000)) {
          if (!s || typeof s !== "object") continue;
          const uid = String(s.id ?? "");
          if (keep.has(uid)) continue;
          const v = [str(s.name), (str(s.email) || "").trim().toLowerCase() || null, str(s.username), str(s.org_id), str(s.role, 80)];
          if (v[1] && forgotten.has(v[1])) continue;
          keep.add(uid);
          if (whoId && uid === whoId && v[1] === myEmail && INSTR_RE.test(v[4] || "")) selfInstr = true;
          list.push([uid, ...v]);
        }
        list.sort((a, b) => binCmp(a[0], b[0]));
        // A class list longer than the 3,000 read here is cut short (see below): never snapshotted.
        const cut = byOu.get(ou).classlist.length > 3000;
        norm.set(ou, { keep, list, cut, hash: cut ? null : await sha256hex(enc.encode(JSON.stringify(list))) });
      }
      const oldSnap = new Map(withRoster.length ? (await db.prepare("SELECT ou, hash FROM roster_snap WHERE ou IN (SELECT value FROM json_each(?))").bind(JSON.stringify(withRoster)).all()).results.map(r => [String(r.ou), r.hash]) : []);
      const rosterDiff = withRoster.filter(ou => !norm.get(ou).hash || oldSnap.get(ou) !== norm.get(ou).hash);
      const oldRoster = rosterDiff.length ? await sel("SELECT ou,user_id,name,email,username,org_id,role FROM roster WHERE ou IN (%IN%)", rosterDiff) : [];
      // Quiz lists the same way (bsq_hash): a course whose Brightspace quiz list hashes to the value saved
      // by the last full compare is stored exactly like that (triggers delete the hash on any other change
      // to those bs_quizzes columns), so its bs_quizzes rows are not read ("own": its quizzes with the professor's own password).
      const ACCOM = Math.max(1, Math.min(10, Number(env.ACCOM_MULT) || 3));   // worst-case accommodation time multiplier
      const qNorm = new Map();
      for (const ou of withQuiz) {
        const qs = byOu.get(ou).quizzes, keep = new Set(), list = [];
        for (const q of qs.slice(0, 1000)) {
          if (!q || typeof q !== "object" || q.qi == null) continue;
          const qi = String(q.qi); if (keep.has(qi)) continue; keep.add(qi);
          const qt = examTool("", q.tool);   // the exam tool the Sync read in the exam (its name or its description)
          list.push([qi, str(q.name), q.active ? 1 : 0, str(q.start, 40), str(q.end, 40), str(q.due, 40), q.has_password ? 1 : 0, q.lq_password === true ? 1 : 0, overMinOf(q, ACCOM), ...(qt ? [qt] : [])]);
        }
        list.sort((a, b) => binCmp(a[0], b[0]));
        qNorm.set(ou, qs.length > 1000 ? null : await sha256hex(enc.encode(JSON.stringify(list))));
      }
      const oldQh = new Map(withQuiz.length ? (await db.prepare("SELECT ou, hash, own FROM bsq_hash WHERE ou IN (SELECT value FROM json_each(?))").bind(JSON.stringify(withQuiz)).all()).results.map(r => [String(r.ou), r]) : []);
      const quizDiff = withQuiz.filter(ou => !qNorm.get(ou) || !oldQh.has(ou) || oldQh.get(ou).hash !== qNorm.get(ou));
      const oldBq = quizDiff.length ? await sel("SELECT ou,qi,name,active,start_date,end_date,due_date,bs_has_password,bs_password_is_ours,over_min,tool FROM bs_quizzes WHERE ou IN (%IN%)", quizDiff) : [];
      const same = (a, b) => (a == null ? null : String(a)) === (b == null ? null : String(b));
      const st = [], tcRows = [], touch = [], rUp = [], bUp = [];
      const touchBefore = new Date(Date.now() - 600000).toISOString();   // "last synced" kept fresh to 10 min
      for (const ou of A) {
        const c = byOu.get(ou), o = oldTc.get(ou);
        const v = [str(c.name), str(c.code), str(c.role, 80)];
        if (!o || !same(o.name, v[0]) || !same(o.code, v[1]) || !same(o.role, v[2]) || Number(o.in_sync) === 0) tcRows.push([me.id, ou, ...v, t, 1]);
        else if (!o.synced_at || o.synced_at < touchBefore) touch.push(ou);
      }
      st.push(...multiInsert(db, "INSERT INTO teacher_courses (teacher_id,ou,name,code,role,synced_at,in_sync)", 7, tcRows,
        "ON CONFLICT(teacher_id,ou) DO UPDATE SET name=excluded.name,code=excluded.code,role=excluded.role,synced_at=excluded.synced_at,in_sync=1"));
      // A big Sync arrives in parts (roster_part: some classes' lists, no exams), then one request with every
      // class and its exams: a part never says which classes the professor no longer has.
      // Parity with the Sync panel: a class this Sync no longer lists (ended, hidden, dropped) leaves the
      // dashboard too. One statement; writes only the rows that change (0 on a repeat sync).
      if (Array.isArray(body.courses) && body.roster_part !== true) st.push(db.prepare("UPDATE teacher_courses SET in_sync=0 WHERE teacher_id=? AND COALESCE(in_sync,1)<>0 AND ou NOT IN (SELECT value FROM json_each(?))").bind(me.id, JSON.stringify(A)));
      for (const part of chunk(touch, 98)) st.push(db.prepare(`UPDATE teacher_courses SET synced_at=? WHERE teacher_id=? AND ou IN (${placeholders(part.length)})`).bind(t, me.id, ...part));
      // Class lists: upsert changed/new students, delete the ones Brightspace no longer lists.
      // Each course's writes and its new roster_snap row go out as ONE group (one db.batch = one
      // transaction), so the snapshot can never describe a half-written class list. A group too big for
      // one batch first deletes the old snapshot in its own batch (a failure then leaves none).
      const groups = st.map(x => [x]);
      const group = (list, gone) => { if (list.length > 100 && gone) groups.push([gone]); groups.push(list); };
      const oldR = new Map(oldRoster.map(r => [String(r.ou) + "\u0000" + String(r.user_id), r]));
      let rosterDropped = false;
      for (const ou of rosterDiff) {
        const { keep, list, cut, hash } = norm.get(ou), g = [], up = [];
        for (const [uid, ...v] of list) {
          const o = oldR.get(ou + "\u0000" + uid);
          if (!o || !same(o.name, v[0]) || !same(o.email, v[1]) || !same(o.username, v[2]) || !same(o.org_id, v[3]) || !same(o.role, v[4])) up.push([ou, uid, ...v, t]);
        }
        rUp.push(...up);
        // A class list longer than the 3,000 read here is cut short: dropping "missing" students would then
        // remove real ones (and the gate could no longer admit them), so nobody is dropped for that course.
        const drop = cut ? [] : oldRoster.filter(r => String(r.ou) === ou && !keep.has(String(r.user_id))).map(r => String(r.user_id));
        if (drop.length) rosterDropped = true;
        for (const part of chunk(drop, 98)) g.push(db.prepare(`DELETE FROM roster WHERE ou=? AND user_id IN (${placeholders(part.length)})`).bind(ou, ...part));
        g.push(...multiInsert(db, "INSERT INTO roster (ou,user_id,name,email,username,org_id,role,synced_at)", 8, up,
          "ON CONFLICT(ou,user_id) DO UPDATE SET name=excluded.name,email=excluded.email,username=excluded.username,org_id=excluded.org_id,role=excluded.role,synced_at=excluded.synced_at"));
        const gone = oldSnap.has(ou) ? db.prepare("DELETE FROM roster_snap WHERE ou=?").bind(ou) : null;
        if (hash) g.push(db.prepare("INSERT INTO roster_snap (ou,hash,rows,at) VALUES (?,?,?,?) ON CONFLICT(ou) DO UPDATE SET hash=excluded.hash,rows=excluded.rows,at=excluded.at").bind(ou, hash, JSON.stringify(list.map(x => [x[0], x[1], x[2], x[3], x[5]])), t));
        else if (gone) g.push(gone);    // cut list: no snapshot
        if (g.length) group(g, gone);
      }
      // Brightspace quizzes: same diff. bs_password_is_ours survives only while the quiz still has a password.
      // Same grouping with the course's bsq_hash row.
      const oldQ = new Map(oldBq.map(r => [String(r.ou) + "\u0000" + String(r.qi), r]));
      for (const ou of quizDiff) {
        const keep = new Set(), g = [], up = [], own = [];
        for (const q of byOu.get(ou).quizzes.slice(0, 1000)) {
          if (!q || typeof q !== "object" || q.qi == null) continue;
          const qi = String(q.qi); if (keep.has(qi)) continue; keep.add(qi);
          const o = oldQ.get(ou + "\u0000" + qi);
          // A password in LOCKqz's own format (lq_password: "LQ-" + 8 of rid()'s letters, or a gate code
          // "LQ-" + 10 hex) is ours, never the professor's: e.g. a course copied from a term LOCKqz
          // protected keeps the old code, which nobody can hand out any more -> auto-protect replaces it.
          const v = [str(q.name), q.active ? 1 : 0, str(q.start, 40), str(q.end, 40), str(q.due, 40), q.has_password ? 1 : 0, (q.has_password && (typeof q.lq_password === "boolean" ? q.lq_password : (o && Number(o.bs_password_is_ours) === 1))) ? 1 : 0, overMinOf(q, ACCOM), examTool("", q.tool)];
          if (v[5] === 1 && v[6] === 0) own.push(qi);   // the professor's own password on it (kept in bsq_hash.own)
          if (!o || !same(o.name, v[0]) || Number(o.active) !== v[1] || !same(o.start_date, v[2]) || !same(o.end_date, v[3]) || !same(o.due_date, v[4]) || Number(o.bs_has_password) !== v[5] || Number(o.bs_password_is_ours) !== v[6] || !same(o.over_min, v[7]) || !same(o.tool, v[8])) up.push([ou, qi, ...v, t]);
        }
        bUp.push(...up);
        const drop = byOu.get(ou).quizzes.length > 1000 ? [] : oldBq.filter(r => String(r.ou) === ou && !keep.has(String(r.qi))).map(r => String(r.qi));
        for (const part of chunk(drop, 98)) g.push(db.prepare(`DELETE FROM bs_quizzes WHERE ou=? AND qi IN (${placeholders(part.length)})`).bind(ou, ...part));
        g.push(...multiInsert(db, "INSERT INTO bs_quizzes (ou,qi,name,active,start_date,end_date,due_date,bs_has_password,bs_password_is_ours,over_min,tool,synced_at)", 12, up,
          "ON CONFLICT(ou,qi) DO UPDATE SET name=excluded.name,active=excluded.active,start_date=excluded.start_date,end_date=excluded.end_date,due_date=excluded.due_date,bs_has_password=excluded.bs_has_password,bs_password_is_ours=excluded.bs_password_is_ours,over_min=excluded.over_min,tool=excluded.tool,synced_at=excluded.synced_at," +
          // prot_at / unprot_at: when Brightspace showed LOCKqz's password go on / come off (the only proof an exam was protected).
          "prot_at=CASE WHEN excluded.bs_password_is_ours=1 AND (COALESCE(bs_password_is_ours,0)<>1 OR prot_at IS NULL) THEN excluded.synced_at ELSE prot_at END," +
          "unprot_at=CASE WHEN excluded.bs_password_is_ours=1 THEN NULL WHEN COALESCE(bs_password_is_ours,0)=1 THEN excluded.synced_at ELSE unprot_at END"));
        const gone = oldQh.has(ou) ? db.prepare("DELETE FROM bsq_hash WHERE ou=?").bind(ou) : null;
        if (qNorm.get(ou)) g.push(db.prepare("INSERT INTO bsq_hash (ou,hash,own) VALUES (?,?,?) ON CONFLICT(ou) DO UPDATE SET hash=excluded.hash,own=excluded.own").bind(ou, qNorm.get(ou), JSON.stringify(own)));
        else if (gone) g.push(gone);
        if (g.length) group(g, gone);
      }
      const trustSame = rUp.length === 0 && !rosterDropped && tcRows.length === 0, idBefore = [!!me.verified, me.bs_user_id];
      // Pack the groups into batches of <= 100 statements without splitting a group (a bigger one is split).
      const batches = []; let cur = [];
      for (const g of groups) {
        if (cur.length && cur.length + g.length > 100) { batches.push(cur); cur = []; }
        if (g.length > 100) { batches.push(...chunk(g, 100)); continue; }
        cur.push(...g);
      }
      if (cur.length) batches.push(cur);
      for (const b of batches) await db.batch(b);
      if (bUp.length) for (const ou of new Set(bUp.map(r => r[0]))) await liveBust(await cacheBase(), ou);
      // VERIFY ONLY FROM A TRUSTED ROSTER -- a student can never become a professor. Verified iff the
      // account is VOUCHED (admin invite) AND a trusted roster lists this email as Instructor with the
      // Brightspace id bound above. A grad student who instructs one course and takes another is still
      // verified; a pure student is never an Instructor anywhere. Written only when it changes.
      if (!me.admin) {
        // I-B1: an invited professor whose course nobody trusted has synced yet verifies through their
        // OWN Sync: the account is vouched, its email was fixed by the admin's invite, and the class list
        // its own Brightspace login returned lists that email + its own Brightspace id as Instructor.
        // (Unvouched accounts never get here: canStore is false, so selfInstr stays false.)
        // A professor who confirmed his email himself (sign-up code or school Google; kept as a 'self-' invite row)
        // verifies the same way, with no admin step -- unless LOCKqz knows that email as a student (a confirmed
        // student install, or a trusted class list naming it only as student/TA).
        const pin = selfInstr && !me.verified && me.vouched && (!me.bs_user_id || me.bs_user_id === whoId)
          ? await db.prepare("SELECT code FROM invites WHERE used_by=? AND email=? AND used_at IS NOT NULL ORDER BY (code LIKE 'self-%') LIMIT 1").bind(myEmail, myEmail).first() : null;
        if (pin && (!String(pin.code).startsWith("self-")
            || (!(await db.prepare("SELECT 1 FROM devices WHERE student=? AND student_verified=1 LIMIT 1").bind(myEmail).first()) && !(await lockedOnly(myEmail))))) {
          const u = await db.prepare("UPDATE teachers SET bs_user_id=?, verified=1 WHERE id=? AND vouched=1 AND (bs_user_id IS NULL OR bs_user_id='' OR bs_user_id=?)").bind(whoId, me.id, whoId).run();
          if (u.meta.changes) { me.bs_user_id = whoId; me.verified = true; }
        }
        const prof = me.vouched && me.bs_user_id ? await db.prepare(`SELECT 1 FROM roster r WHERE r.email=? AND r.user_id=? AND ${INSTR_SQL} AND ${TRUSTED_TC} LIMIT 1`).bind(myEmail, String(me.bs_user_id)).first() : null;
        if (!!prof !== !!me.verified) { await db.prepare("UPDATE teachers SET verified=? WHERE id=?").bind(prof ? 1 : 0, me.id).run(); me.verified = !!prof; }
      }
      // Re-check AFTER the writes: a professor syncing a course for the first time becomes its trusted
      // instructor only now (their course row + roster are in), so seed eviction must come after.
      // Nothing this sync wrote can change who instructs what (no class-list or course row, same account
      // state): the answer from before the writes stands (saves the second roster read).
      const trusted = trustSame && idBefore[0] === !!me.verified && idBefore[1] === me.bs_user_id ? new Set(A.filter(o => trusted0.has(o))) : (tiCache.clear(), await trustedOus(A));
      const mineA = A.filter(o => trusted.has(o)), st2 = [];
      // A trusted owner syncing a course evicts any seed rows a non-trusted account left on it.
      for (const part of chunk(mineA, 98)) st2.push(db.prepare(`DELETE FROM teacher_courses WHERE ou IN (${placeholders(part.length)}) AND teacher_id<>? AND teacher_id<>'admin' AND teacher_id NOT IN (SELECT id FROM teachers WHERE role='admin' OR verified=1)`).bind(...part, me.id));
      // Protect-by-default: quizzes that have not ended get a LOCKqz password automatically (courses you
      // instruct, paid) -- inactive (hidden/draft) ones too, so they are covered the moment they open
      // (F10). A quiz with the professor's OWN Brightspace password too: the Sync saves that password first
      // (C3) and puts it back when LOCKqz is switched off for the exam or the class; students never need it,
      // LOCKqz enters its own. An exam the professor switched off stays off (lockqz_off).
      const quizOus = mineA.filter(ou => Array.isArray(byOu.get(ou).quizzes));
      const paidSet = quizOus.length ? await paidOusFor(me, quizOus) : new Set();
      const autoOus = quizOus.filter(ou => paidSet.has(ou));
      // The answer's protect/clear lists, read once: they also tell auto-protect which quizzes LOCKqz
      // already holds, and are re-read at the end only if this request changed quizzes.
      let pre = await bsState(mineA);
      // An exam the professor deleted in Brightspace (his own Brightspace's full quiz list for the course no longer has
      // it): LOCKqz lets go of it. There is nothing left to put a password on, so its row is removed and the Sync tab
      // is not asked to. Only the professor whose Sync protected it decides this (his view of the course); a password
      // still waiting to be removed is dropped only in a course no other professor syncs.
      const liveQi = new Map(quizOus.filter(ou => byOu.get(ou).quizzes.length <= 1000).map(ou => [ou, new Set(byOu.get(ou).quizzes.map(q => String(q && q.qi || "")))]));
      const isGone = r => liveQi.has(String(r.ou)) && !liveQi.get(String(r.ou)).has(String(r.qi));
      if (pre.protect.some(isGone) || pre.clear.some(isGone)) {
        const drop = new Set(), key = r => String(r.ou) + "-" + String(r.qi);
        for (const ou of new Set(pre.protect.filter(isGone).map(r => String(r.ou)))) {
          const own = new Set((await db.prepare("SELECT qi FROM quizzes WHERE ou=? AND teacher_id=? AND qi IS NOT NULL").bind(ou, me.id).all()).results.map(r => String(r.qi)));
          for (const r of pre.protect.filter(isGone)) if (String(r.ou) === ou && own.has(String(r.qi))) {
            drop.add("p" + key(r)); st2.push(db.prepare("DELETE FROM quizzes WHERE ou=? AND qi=? AND teacher_id=?").bind(ou, String(r.qi), me.id)); }
        }
        for (const ou of new Set(pre.clear.filter(isGone).map(r => String(r.ou)))) {
          const others = await db.prepare("SELECT 1 FROM teacher_courses WHERE ou=? AND teacher_id<>? AND teacher_id<>'admin' AND COALESCE(in_sync,1)<>0 AND teacher_id NOT IN (SELECT id FROM teachers WHERE role='admin') LIMIT 1").bind(ou, me.id).first();
          if (others) continue;
          for (const r of pre.clear.filter(isGone)) if (String(r.ou) === ou) { drop.add("c" + key(r)); st2.push(db.prepare("DELETE FROM pending_clear WHERE ou=? AND qi=?").bind(ou, String(r.qi))); }
        }
        if (drop.size) pre = { protect: pre.protect.filter(r => !drop.has("p" + key(r))), clear: pre.clear.filter(r => !drop.has("c" + key(r))) };
      }
      // An exam another exam tool now runs, by its name in this Sync's own quiz list or by what the tool wrote into the
      // exam's description (Honorlock writes there and puts its own password on the exam; examTool): LOCKqz lets go of it,
      // as when the professor switches it off (LOCKqz's password comes off at this Sync, the professor's or the tool's own
      // setting stays or goes back), so that tool's browser, extension or password works. Auto-protect below skips it too,
      // and the dashboard and the Sync panel both list it as "Uses <tool>".
      const toolAny = new Set();
      for (const ou of quizOus) for (const q of byOu.get(ou).quizzes.slice(0, 1000)) {
        if (!q || typeof q !== "object") continue;
        if (examTool(q.name, q.tool)) toolAny.add(`${ou}-${String(q.qi || "")}`);
      }
      const letGo = pre.protect.filter(r => toolAny.has(`${r.ou}-${r.qi}`) && Number(r.gated) !== 1);
      for (const r of letGo) st2.push(db.prepare("INSERT OR REPLACE INTO pending_clear (ou,qi,password) VALUES (?,?,?)").bind(String(r.ou), String(r.qi), r.password),
        db.prepare("DELETE FROM quizzes WHERE ou=? AND qi=?").bind(String(r.ou), String(r.qi)));
      // Classes the professor turned LOCKqz off for (Sync panel or dashboard): no auto-protect there.
      const offSet = await classOff(mineA);
      let add = [];
      if (autoOus.length) {
        const seen = new Set(), autoSet = new Set(autoOus);
        for (const r of [...pre.protect, ...pre.clear]) if (autoSet.has(String(r.ou))) seen.add(String(r.ou) + "-" + String(r.qi));
        for (const part of chunk(autoOus, 98))
          (await db.prepare(`SELECT ou,qi FROM lockqz_off WHERE ou IN (${placeholders(part.length)})`).bind(...part).all())
            .results.forEach(r => seen.add(String(r.ou) + "-" + String(r.qi)));
        for (const ou of autoOus.filter(o => !offSet.has(o))) for (const q of byOu.get(ou).quizzes.slice(0, 1000)) {
          const qi = String(q && q.qi || ""); if (!/^\d+$/.test(qi) || seen.has(`${ou}-${qi}`)) continue;
          if (toolAny.has(`${ou}-${qi}`)) continue;   // another exam tool runs it (examTool)
          const end = q.end ? Date.parse(q.end) : NaN; if (!isNaN(end) && end < Date.now()) continue;   // skip ended quizzes
          seen.add(`${ou}-${qi}`);
          add.push([rid(8), str(q.name), null, "LQ-" + rid(8), t, qi, me.id, `${ou}-${qi}`, ou, 0]);
        }
        st2.push(...multiInsert(db, "INSERT OR IGNORE INTO quizzes (quiz_id,title,url,password,created_at,qi,teacher_id,lock_id,ou,gated)", 10, add));
      }
      // Retention (H15) + D1 storage: bounded clean-up of old rows, at most ~1,000 rows per sync.
      st2.push(...purgeStmts());
      await runBatches(db, st2);
      const released = await releaseUnpaid(me);
      // Only hand back passwords for courses this caller instructs (never leak another course's).
      // ous: the classes the dashboard shows after this Sync (the panel shows exactly these);
      // class_off: those of them the professor turned LOCKqz off for.
      // fee: what students pay this semester (the Sync panel's Send email names it), null while the fee is off.
      return json({ ...(add.length || released || letGo.length ? await bsState(mineA) : pre), auto_gate: gateRequired(), ous: A, class_off: [...offSet], fee: stuFee() });
    }
    // The Sync's first step when the dashboard asked (a switch there, or Sync now): only what Brightspace does not
    // have yet (exams switched on whose LOCKqz password is not confirmed there, and passwords waiting to come off), from
    // what LOCKqz holds, with no Brightspace upload. The change then reaches Brightspace in seconds; the full Sync
    // follows as always. Same classes and rows as /sync's answer (the classes this account's last Sync listed that it
    // instructs).
    if (p === "/sync-state" && request.method === "POST") {
      const host = String(body.host || "").trim().toLowerCase();
      if (host && !bsHosts(env).includes(host)) return json({ error: "LOCKqz is not set up for this school yet.", reason: "other_school" }, 403);
      const cs = (await db.prepare("SELECT ou FROM teacher_courses WHERE teacher_id=? AND COALESCE(in_sync,1)<>0 LIMIT 200").bind(me.id).all()).results.map(r => String(r.ou));
      const mineA = [...await trustedOus(cs)];
      if (!mineA.length) return json({ protect: [], clear: [], quick: true });
      const st = await bsState(mineA), set = new Set();
      for (const part of chunk(mineA, 98))
        (await db.prepare(`SELECT ou,qi FROM bs_quizzes WHERE ou IN (${placeholders(part.length)}) AND bs_password_is_ours=1`).bind(...part).all()).results.forEach(r => set.add(String(r.ou) + "-" + String(r.qi)));
      const want = st.protect.filter(r => !set.has(String(r.ou) + "-" + String(r.qi))).slice(0, 40);
      const tools = new Set();   // an exam another exam tool runs: the full Sync lets go of it (examTool), never set it now
      if (want.length) (await db.prepare(`SELECT b.ou, b.qi, b.name, b.tool FROM json_each(?) j JOIN bs_quizzes b ON b.ou=json_extract(j.value,'$[0]') AND b.qi=json_extract(j.value,'$[1]')`).bind(JSON.stringify(want.map(r => [String(r.ou), String(r.qi)]))).all()).results
        .forEach(b => { if (examTool(b.name, b.tool)) tools.add(String(b.ou) + "-" + String(b.qi)); });
      return json({ protect: want.filter(r => !tools.has(String(r.ou) + "-" + String(r.qi))), clear: st.clear.slice(0, 40), quick: true });
    }
    if (p === "/sync-result" && request.method === "POST") {
      const list = (Array.isArray(body.results) ? body.results : []).slice(0, 1000).filter(r => r && typeof r === "object");
      const okOus = await trustedOus(list.map(r => String(r.ou || "")));   // only the course's trusted instructor
      const st = [];
      for (const r of list) {
        const ou = String(r.ou||""), qi = String(r.qi||"");
        if (!okOus.has(ou) || !/^\d+$/.test(qi)) continue;
        // C3: the professor's own settings, saved ONCE before LOCKqz first changes them (an existing
        // saved value is never overwritten until the quiz is released).
        if (r.status !== "cleared") {
          if ("orig_password" in r && (r.orig_password === null || typeof r.orig_password === "string"))
            st.push(db.prepare("UPDATE bs_quizzes SET orig=json_set(COALESCE(orig,'{}'),'$.pw',?) WHERE ou=? AND qi=? AND json_type(COALESCE(orig,'{}'),'$.pw') IS NULL").bind(r.orig_password === null ? null : String(r.orig_password).slice(0, 200), ou, qi));
          if ("orig_hidden" in r && typeof r.orig_hidden === "boolean")
            st.push(db.prepare("UPDATE bs_quizzes SET orig=json_set(COALESCE(orig,'{}'),'$.hidden',json(?)) WHERE ou=? AND qi=? AND json_type(COALESCE(orig,'{}'),'$.hidden') IS NULL").bind(r.orig_hidden ? "true" : "false", ou, qi));
        }
        if (r.status === "set" || r.status === "already")
          st.push(db.prepare("UPDATE bs_quizzes SET prot_at=CASE WHEN COALESCE(bs_password_is_ours,0)=1 AND prot_at IS NOT NULL THEN prot_at ELSE ? END, unprot_at=NULL, bs_password_is_ours=1, bs_has_password=1, sync_err=NULL WHERE ou=? AND qi=? AND NOT (COALESCE(bs_password_is_ours,0)=1 AND COALESCE(bs_has_password,0)=1 AND prot_at IS NOT NULL AND unprot_at IS NULL AND sync_err IS NULL)").bind(now(), ou, qi));
        else if (r.status === "cleared") {
          st.push(db.prepare("DELETE FROM pending_clear WHERE ou=? AND qi=?").bind(ou, qi));
          st.push(db.prepare("UPDATE bs_quizzes SET unprot_at=CASE WHEN COALESCE(bs_password_is_ours,0)=1 THEN ? ELSE unprot_at END, bs_password_is_ours=0, orig=NULL, sync_err=NULL WHERE ou=? AND qi=? AND (COALESCE(bs_password_is_ours,0)<>0 OR orig IS NOT NULL OR sync_err IS NOT NULL)").bind(now(), ou, qi));
        } else if (r.status === "error") {
          // What Brightspace answered is kept on the exam (sync_err) until it takes the change: the dashboard shows
          // "Brightspace refused" for it instead of waiting.
          const msg = String(r.msg||"").slice(0,300);
          st.push(db.prepare("INSERT INTO events (device_id,student,quiz_id,event,detail,ts) VALUES (?,?,?,?,?,?)").bind(null, null, `${ou}-${qi}`, "brightspace_sync_error", msg, now()));
          st.push(db.prepare("UPDATE bs_quizzes SET sync_err=? WHERE ou=? AND qi=? AND sync_err IS NOT ?").bind(msg || "error", ou, qi, msg || "error"));
        }
      }
      await runBatches(db, st);
      return json({ ok:true });
    }
    // LOCKqz on/off for a WHOLE class (the class switch on the Sync panel and the dashboard). The caller
    // then turns each of the class's quizzes on/off with /protect; this row decides what happens to the
    // class's NEW quizzes (off: auto-protect skips them) and is what both screens show for a class with no
    // exams yet. Written only when it changes.
    // The extension checked in (every few hours while the browser is open): the T-70 check-in email stays
    // quiet. One write per professor per 4 h at most.
    if (p === "/ext-seen" && request.method === "POST") {
      if (me.admin) return json({ ok: true });
      const cut = new Date(Date.now() - 4 * 3600000).toISOString();
      await db.prepare("UPDATE teachers SET ext_seen=? WHERE id=? AND (ext_seen IS NULL OR ext_seen<?)").bind(now(), me.id, cut).run();
      return json({ ok: true });
    }
    // The extension's popup: counts only (classes, protected exams, the next exam and how many of its
    // students installed) -- never a student's name or email. Also counts as a check-in.
    if (p === "/ext-status") {
      const cs = (await db.prepare("SELECT ou,name,code,synced_at FROM teacher_courses WHERE teacher_id=? AND COALESCE(in_sync,1)<>0 ORDER BY name LIMIT 200").bind(me.id).all()).results;
      const ous = cs.map(c => String(c.ou));
      let exams = 0, waiting = 0, next = null;
      if (ous.length) {
        const off = await classOff(ous), live = ous.filter(o => !off.has(o)), nowIso = now();
        for (const part of chunk(live, 98)) {
          const rows = (await db.prepare(`SELECT b.ou AS ou, b.qi AS qi, b.name AS name, b.start_date AS start_date, b.bs_password_is_ours AS ours FROM bs_quizzes b JOIN quizzes q ON q.ou=b.ou AND q.qi=b.qi WHERE b.ou IN (${placeholders(part.length)}) AND (b.end_date IS NULL OR b.end_date>?)`).bind(...part, nowIso).all()).results;
          // Protected = LOCKqz's password confirmed in Brightspace; the rest are waiting to be set there.
          for (const r of rows) { if (Number(r.ours) === 1) exams++; else waiting++; }
          for (const r of rows) if (r.start_date && r.start_date > nowIso && (!next || r.start_date < next.start_date)) next = r;
        }
        if (next) {
          const sp = await classRecipients(String(next.ou), "split");
          const c = cs.find(x => String(x.ou) === String(next.ou)) || {};
          next = { course: String(c.name || "").replace(/^\d+_\w+\s*/, "").slice(0, 120), name: String(next.name || "").slice(0, 120), start: next.start_date, total: sp.all.length, ready: sp.all.length - sp.missing.length, unpaid: sp.unpaid.length };
        }
      }
      if (!me.admin) { const cut = new Date(Date.now() - 4 * 3600000).toISOString();
        await db.prepare("UPDATE teachers SET ext_seen=? WHERE id=? AND (ext_seen IS NULL OR ext_seen<?)").bind(now(), me.id, cut).run(); }
      // name: the toolbar popup greets "Prof. <last word of name>", so it gets "First Last" with no title, degree or
      // suffix ("Dr. Jane Smith, PhD" -> "Jane Smith", "Bristow, Duke" -> "Duke Bristow").
      const shown = me.name ? (() => { let t = String(me.name).trim(); const m = t.match(/^([^,]+),\s*(.+)$/); if (m && !NAME_EXTRA.test(m[2].trim())) t = m[2] + " " + m[1];
        return t.split(/[\s,]+/).filter(x => x && !NAME_EXTRA.test(x)).join(" ") || null; })() : null;
      return json({ name: shown, classes: cs.length, exams, waiting, next, last_sync: cs.map(c => c.synced_at).filter(Boolean).sort().pop() || null });
    }
    // Automatic reminders (48 h / 3 h before each exam, to students without LOCKqz) on or off for a class.
    if (p === "/class-mail" && request.method === "POST") {
      const ou = String(body.ou||"");
      if (!/^\d+$/.test(ou)) return json({ error:"bad class" }, 400);
      if (!me.admin && !(await trustedInstructor(ou))) return json({ error:"Only the professor of this class can change this." }, 403);
      if (body.reminders) await db.prepare("DELETE FROM class_mail WHERE ou=?").bind(ou).run();
      else await db.prepare("INSERT INTO class_mail (ou,reminders,teacher_id,at) VALUES (?,0,?,?) ON CONFLICT(ou) DO UPDATE SET reminders=0, at=excluded.at").bind(ou, me.id, now()).run();
      return json({ ou, reminders: !!body.reminders });
    }
    // Email the class (kind "all") or only the students who have not installed LOCKqz (kind "missing"),
    // from LOCKqz, signed by the professor, Reply-To the professor. One row per class per kind per day.
    // Email students: the professor sends it from their OWN mailbox (their mail app opens with this draft),
    // so it costs LOCKqz's Gmail nothing and students see their professor's name. LOCKqz only returns the
    // addresses + message and remembers that the class was emailed (the Set-up step and "Remind" button).
    if (p === "/email/students" && request.method === "POST") {
      // Set-up step 3: every class at once -> one draft, all their students (deduplicated) in Bcc.
      if (Array.isArray(body.ous)) {
        const ous = [...new Set(body.ous.map(String))].filter(o => /^\d+$/.test(o)).slice(0, 40);
        if (!ous.length) return json({ error:"bad class" }, 400);
        const to = new Set(), names = [];
        // Every class in a handful of database calls, however many classes there are (Workers Free: 50 per request).
        if (!me.admin) { const mine = await trustedOus(ous); if (ous.some(o => !mine.has(o))) return json({ error:"Only the professor of this class can email it." }, 403); }
        const cs = new Map();   // each class's name: the caller's own row first
        for (const r of (await db.prepare(`SELECT ou, name, code, teacher_id FROM teacher_courses WHERE ou IN (${placeholders(ous.length)})`).bind(...ous).all()).results)
          if (!cs.has(String(r.ou)) || r.teacher_id === me.id) cs.set(String(r.ou), r);
        await rosterSnaps(ous);
        const marks = [];
        for (const ou of ous) {
          const c = cs.get(ou) || {};
          const list = await classRecipients(ou, "all"); if (!list.length) continue;
          list.forEach(e => to.add(e)); const nm = courseCode(c) || courseLabel(c); if (!names.includes(nm)) names.push(nm);   // two sections of one course: named once
          marks.push(db.prepare("INSERT INTO mail_sent (ou,kind,day,n,at) VALUES (?,?,?,?,?) ON CONFLICT(ou,kind,day) DO UPDATE SET n=n+excluded.n, at=excluded.at").bind(ou, "all", laToday(), list.length, now()));
          if (!me.admin) marks.push(db.prepare("INSERT OR IGNORE INTO mail_sent (ou,kind,day,n,at) VALUES (?,'prof','first',1,?)").bind(ou, now()));   // emailed by its professor (openSql)
        }
        await runBatches(db, marks);
        if (!to.size) return json({ to: [], kind: "all", none: true });
        const prof = (await profName(me.name, me.email)), last = lastName(prof) || prof;
        const label = names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : names[0];
        const m = MAIL.student({ course: label, code: null, prof, last, firstExam: null, fee: stuFee() });
        const text = String(m.text).replace(/\n\n--\nSent by LOCKqz on behalf of[^\n]*$/, "").replace(" uses LOCKqz for exams", names.length > 1 ? " use LOCKqz for exams" : " uses LOCKqz for exams");
        return json({ to: [...to], kind: "all", subject: "Install LOCKqz before your first exam", text });
      }
      const ou = String(body.ou||""), kind = body.kind === "missing" ? "missing" : "all";
      if (!/^\d+$/.test(ou)) return json({ error:"bad class" }, 400);
      if (!me.admin && !(await trustedInstructor(ou))) return json({ error:"Only the professor of this class can email it." }, 403);
      const c = await db.prepare("SELECT name, code FROM teacher_courses WHERE ou=? ORDER BY teacher_id=? DESC LIMIT 1").bind(ou, me.id).first() || {};
      const sp = kind === "missing" ? await classRecipients(ou, "split") : null, list = sp ? sp.missing : await classRecipients(ou, kind);
      if (!list.length) return json({ to: [], kind, none: true });
      const prof = (await profName(me.name, me.email)), last = lastName(prof) || prof;
      // The first exam LOCKqz actually covers: a protected quiz (password set or waiting) in a class that is
      // covered (on, signed-up professor). A class LOCKqz does not cover names no exam.
      const fe = (await courseCovered(ou)) ? await db.prepare("SELECT b.name AS name, b.start_date AS start_date FROM bs_quizzes b JOIN quizzes q ON q.ou=b.ou AND q.qi=b.qi WHERE b.ou=? AND b.start_date>? ORDER BY b.start_date LIMIT 1").bind(ou, now()).first() : null;
      let m;
      if (kind === "all") m = MAIL.student({ course: c.name, code: c.code, prof, last, firstExam: fe, fee: stuFee() });
      else { const lead = fe && fe.start_date ? Date.parse(fe.start_date) - Date.now() : NaN, unp = new Set(sp.unpaid), notInst = list.some(e => !unp.has(e));
        // One draft: install wording when anyone has not installed; the pay line when anyone installed but has not paid.
        m = MAIL.reminder({ course: c.name, code: c.code, prof, last, exam: fe && fe.name ? fe.name : "your next exam", when: isNaN(lead) ? "coming up" : inWords(lead), start_date: fe ? fe.start_date : null, unpaid: !notInst, fee: stuFee() });
        if (notInst && unp.size) m = { ...m, text: String(m.text).replace("LOCKqz is not installed on your computer yet", "LOCKqz is not ready on your computer yet")
          .replace("Without it the exam will not open.", `Without it the exam will not open.\n\nAlready installed LOCKqz? Then your semester fee is not paid \u2014 pay at ${SITE_URL}/pay before the exam.`) }; }
      // The professor sends it themselves: drop LOCKqz's "sent on behalf of" footer from the draft.
      const text = String(m.text).replace(/\n\n--\nSent by LOCKqz on behalf of[^\n]*$/, "");
      const mk = [db.prepare("INSERT INTO mail_sent (ou,kind,day,n,at) VALUES (?,?,?,?,?) ON CONFLICT(ou,kind,day) DO UPDATE SET n=n+excluded.n, at=excluded.at").bind(ou, kind, laToday(), list.length, now())];
      // The class's own professor (never the admin) emailed it: a held class's automatic student email may start (openSql).
      if (!me.admin) mk.push(db.prepare("INSERT OR IGNORE INTO mail_sent (ou,kind,day,n,at) VALUES (?,'prof','first',1,?)").bind(ou, now()));
      await db.batch(mk);
      return json({ to: list, kind, subject: m.subject, text });
    }
    if (p === "/class" && request.method === "POST") {
      const ou = String(body.ou||"");
      if (!/^\d+$/.test(ou)) return json({ error:"bad class" }, 400);
      if (!me.admin && !(await trustedInstructor(ou))) return json({ error:"Only the professor of this class can change LOCKqz for it." }, 403);
      if (body.on) await db.prepare("DELETE FROM course_off WHERE ou=?").bind(ou).run();
      else {
        // Off: LOCKqz leaves the whole class. Its exams that are not over are turned off one by one by the screen
        // (/protect); its past exams that still carry LOCKqz's password let it go here, so a make-up through special
        // access is never stuck behind a password nobody hands out (the next Sync takes it out of Brightspace).
        // A running gate is left to its own switch. Auto-protect never puts a past exam back.
        const past = (await db.prepare("SELECT q.qi AS qi, q.password AS password FROM quizzes q JOIN bs_quizzes b ON b.ou=q.ou AND b.qi=q.qi WHERE q.ou=? AND q.qi IS NOT NULL AND COALESCE(q.gated,0)<>1 AND ((COALESCE(b.end_date,'')<>'' AND b.end_date<?) OR (COALESCE(b.end_date,'')='' AND COALESCE(b.due_date,'')<>'' AND b.due_date<?)) LIMIT 500")
          .bind(ou, now(), new Date(Date.now() - 86400000).toISOString()).all()).results;
        const st = [db.prepare("INSERT INTO course_off (ou,teacher_id,at) VALUES (?,?,?) ON CONFLICT(ou) DO NOTHING").bind(ou, me.id, now())];
        for (const q of past) st.push(db.prepare("INSERT OR REPLACE INTO pending_clear (ou,qi,password) VALUES (?,?,?)").bind(ou, String(q.qi), q.password),
          db.prepare("DELETE FROM quizzes WHERE ou=? AND qi=?").bind(ou, String(q.qi)));
        await runBatches(db, st);
      }
      return json({ ou, on: !!body.on });
    }
    if (p === "/protect" && request.method === "POST") {
      const ou = String(body.ou||""), qi = String(body.qi||"");
      if (!/^\d+$/.test(ou) || !/^\d+$/.test(qi)) return json({ error:"bad quiz" }, 400);
      if (!me.admin && !(await trustedInstructor(ou))) return json({ error:"Only the professor of this course can protect its quizzes." }, 403);
      await db.prepare("UPDATE bs_quizzes SET sync_err=NULL WHERE ou=? AND qi=? AND sync_err IS NOT NULL").bind(ou, qi).run();   // a new change: Brightspace's last answer no longer applies
      const ex = await db.prepare("SELECT q.quiz_id AS quiz_id, q.password AS password, (SELECT password FROM pending_clear WHERE ou=? AND qi=?) AS pc FROM (SELECT 1) one LEFT JOIN quizzes q ON q.qi=? AND q.ou=?").bind(ou, qi, qi, ou).first();
      // Turned on from the Sync panel: its submission address goes on with the password, by the Sync's own rule (an
      // exam that is not over, in a class LOCKqz is on for), not only at the next Sync.
      const mailOf = async () => !mailinOn() ? {} : (await db.prepare("SELECT 1 AS x FROM (SELECT 1) one LEFT JOIN bs_quizzes b ON b.ou=? AND b.qi=? WHERE NOT EXISTS (SELECT 1 FROM course_off co WHERE co.ou=?) AND (b.end_date IS NULL OR b.end_date='' OR b.end_date>?)").bind(ou, qi, ou, now()).first()) ? { mail: await quizMail(ou, qi) } : {};
      if (body.on) {
        const tb = await db.prepare("SELECT name, tool FROM bs_quizzes WHERE ou=? AND qi=?").bind(ou, qi).first(), tool = examTool(tb?.name, tb?.tool);
        if (tool) return json({ error: `This exam runs with ${tool}, which needs its own browser, extension or password. LOCKqz stays off for it.`, tool }, 409);
        if (ex && ex.quiz_id) {
          await db.batch([db.prepare("DELETE FROM pending_clear WHERE ou=? AND qi=?").bind(ou, qi), db.prepare("DELETE FROM lockqz_off WHERE ou=? AND qi=?").bind(ou, qi),
            db.prepare("UPDATE quizzes SET lock_id=? WHERE qi=? AND ou=? AND lock_id IS NOT ?").bind(`${ou}-${qi}`, qi, ou, `${ou}-${qi}`)]);
          return json({ ou, qi, on:true, password: ex.password, ...(await mailOf()) });
        }
        // I-H2: turned off and on again before a Sync removed our password from Brightspace -> reuse
        // that password (it is what Brightspace still holds). Idempotent: a double click adds no row.
        const bq = await db.prepare("SELECT name FROM bs_quizzes WHERE ou=? AND qi=?").bind(ou, qi).first();
        const password = (ex && ex.pc) || ("LQ-" + rid(8));
        await db.batch([
          db.prepare("INSERT INTO quizzes (quiz_id,title,url,password,created_at,qi,teacher_id,lock_id,ou) VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(ou,qi) DO NOTHING").bind(rid(8), bq?.name||null, null, password, now(), qi, me.id, `${ou}-${qi}`, ou),
          db.prepare("DELETE FROM pending_clear WHERE ou=? AND qi=?").bind(ou, qi), db.prepare("DELETE FROM lockqz_off WHERE ou=? AND qi=?").bind(ou, qi)]);
        const now2 = await db.prepare("SELECT password FROM quizzes WHERE ou=? AND qi=?").bind(ou, qi).first();
        return json({ ou, qi, on:true, password: now2 ? now2.password : password, ...(await mailOf()) });
      }
      if (ex && ex.quiz_id) {
        await db.batch([db.prepare("INSERT OR REPLACE INTO pending_clear (ou,qi,password) VALUES (?,?,?)").bind(ou, qi, ex.password),
          db.prepare("DELETE FROM quizzes WHERE qi=? AND ou=?").bind(qi, ou)]);
      }
      // Remember the professor turned it OFF, so the next Sync's auto-protect does not re-add it.
      await db.prepare("INSERT OR REPLACE INTO lockqz_off (ou,qi,teacher_id,at) VALUES (?,?,?,?)").bind(ou, qi, me.id, now()).run();
      return json({ ou, qi, on:false, clear: ex && ex.quiz_id ? ex.password : (ex && ex.pc) || null });
    }
    // Turn the live access gate on/off for a quiz. While on, the Sync tab hides the quiz from everyone
    // and admits only students LOCKqz is actively locking. Requires the course to be synced + protected.
    if (p === "/gate" && request.method === "POST") {
      const ou = String(body.ou||""), qi = String(body.qi||"");
      if (!/^\d+$/.test(ou) || !/^\d+$/.test(qi)) return json({ error:"bad quiz" }, 400);
      if (!me.admin && !(await trustedInstructor(ou))) return json({ error:"Only the professor of this course can gate its quizzes." }, 403);
      const cur = await db.prepare("SELECT gated, sa_keep, teacher_id FROM quizzes WHERE qi=? AND ou=?").bind(qi, ou).first();
      if (!cur) return json({ error:"Protect this quiz first." }, 400);
      // Accommodation list: recorded once when the gate first starts; kept across Sync-tab reloads.
      let keep = cur.sa_keep;
      // add_keep: special access the professor/OSAS added WHILE the gate runs (the Sync tab sends each
      // one once, never LOCKqz's own grants). Joins the accommodation list; only for a running gate.
      if ("add_keep" in body) {
        if (!body.on || Number(cur.gated) !== 1) return json({ error: "gate is not running" }, 409);
        let k0 = []; try { k0 = JSON.parse(keep || "[]").map(String); } catch {}
        const add = (Array.isArray(body.add_keep) ? body.add_keep : []).map(String).filter(x => /^\d+$/.test(x) && !k0.includes(x));
        if (!add.length) return json({ ou, qi, gated: true, keep: k0 });
        keep = JSON.stringify([...k0, ...add].slice(0, 3000));
        await db.prepare("UPDATE quizzes SET sa_keep=? WHERE qi=? AND ou=? AND gated=1").bind(keep, qi, ou).run();
        await liveBust(await cacheBase(), `${ou}-${qi}`);
        return json({ ou, qi, gated: true, keep: JSON.parse(keep) });
      }
      if (body.on && !(Number(cur.gated) === 1 && keep)) keep = JSON.stringify((Array.isArray(body.keep) ? body.keep : []).map(String).filter(x => /^\d+$/.test(x)).slice(0, 3000));
      if (!body.on) keep = null;
      const st = [db.prepare("UPDATE quizzes SET gated=?, sa_keep=?, bs_code=CASE WHEN ?=1 THEN bs_code ELSE NULL END WHERE qi=? AND ou=?").bind(body.on?1:0, keep, body.on?1:0, qi, ou)];
      if (body.on) st.push(db.prepare("DELETE FROM sync_nudges WHERE ou=? AND qi=?").bind(ou, "gate:" + qi));   // gate running: the next disconnection emails once more
      // F4/I-H6: the Sync tab may pass the quiz's dates as Brightspace has them right now (the start
      // check while gated uses them); null = no date in Brightspace.
      const dt = v => v === null ? null : (typeof v === "string" && !isNaN(Date.parse(v)) ? v.slice(0, 40) : undefined);
      if (body.on && ("start" in body || "end" in body)) {
        const s0 = dt(body.start), e0 = dt(body.end);
        if (s0 !== undefined || e0 !== undefined)
          st.push(db.prepare(`UPDATE bs_quizzes SET ${[s0 !== undefined ? "start_date=?" : "", e0 !== undefined ? "end_date=?" : ""].filter(Boolean).join(",")} WHERE ou=? AND qi=?`).bind(...[s0, e0].filter(x => x !== undefined), ou, qi));
      }
      // I-M6: a Sync key kept only because the password was reset/changed during a gate dies when the
      // owner's last gate stops.
      if (!body.on && cur.teacher_id) st.push(db.prepare("UPDATE teachers SET sync_key=NULL, sync_key_kept=0 WHERE id=? AND sync_key_kept=1 AND NOT EXISTS (SELECT 1 FROM quizzes WHERE teacher_id=? AND gated=1)").bind(cur.teacher_id, cur.teacher_id));
      await db.batch(st);
      await liveBust(await cacheBase(), `${ou}-${qi}`);
      return json({ ou, qi, gated: !!body.on, keep: keep ? JSON.parse(keep) : [] });
    }
    // The Sync tab confirms the exact password it just wrote into Brightspace for a gated quiz.
    if (p === "/rotated" && request.method === "POST") {
      const ou = String(body.ou||""), qi = String(body.qi||""), code = String(body.code||"");
      if (!/^\d+$/.test(ou) || !/^\d+$/.test(qi) || !/^LQ-[A-Za-z0-9-]{1,40}$/.test(code)) return json({ error:"bad request" }, 400);
      if (!me.admin && !(await trustedInstructor(ou))) return json({ error:"Only the professor of this course." }, 403);
      const r = await db.prepare("UPDATE quizzes SET bs_code=? WHERE qi=? AND ou=? AND gated=1").bind(code, qi, ou).run();
      return r.meta.changes ? json({ ok: true }) : json({ error: "that quiz is not protected and gated" }, 409);
    }
    // The Sync tab (the professor's own trusted Brightspace session) reports which students Brightspace
    // shows as having SUBMITTED the quiz. This is the only unforgeable proof a quiz actually ended, so
    // a device's "unlock" counts as a clean "done" only when the student is on this list; any other
    // unlock is flagged and the gate keeps their access revoked.
    if (p === "/submitted" && request.method === "POST") {
      const ou = String(body.ou||""), qi = String(body.qi||"");
      if (!/^\d+$/.test(ou) || !/^\d+$/.test(qi)) return json({ error:"bad quiz" }, 400);
      if (!me.admin && !(await trustedInstructor(ou))) return json({ error:"Only the professor of this course." }, 403);
      // C5: {users:[{id, completed:"<ISO>"}]} carries Brightspace's completion time (stored in `at`;
      // Brightspace's time always wins, a later one = a later attempt). The old {user_ids:[...]}/{ids:[...]}
      // shape has no time: at stays NULL ("submitted, time unknown" -> the pre-C5 rule applies on /live).
      const soon = Date.now() + 300000, okAt = x => { const c = Date.parse(String(x || "")); return !isNaN(c) && c <= soon ? new Date(c).toISOString() : null; };
      // users[].all (sync.js from 24 Nov 2026): every attempt's completion time; each one is kept (submissions.ats).
      const users = (Array.isArray(body.users) ? body.users : []).filter(u => u && typeof u === "object" && /^\d+$/.test(String(u.id ?? ""))).slice(0, 3000)
        .map(u => [String(u.id), okAt(u.completed), (Array.isArray(u.all) ? u.all : []).slice(0, 20).map(okAt).filter(Boolean)]);
      const timed = new Map(users.filter(u => u[1]).map(u => [u[0], [u[1], u[2]]]));
      const plain = new Set([...users.filter(u => !u[1]).map(u => u[0]), ...(Array.isArray(body.user_ids) ? body.user_ids : Array.isArray(body.ids) ? body.ids : []).map(String).filter(x => /^\d+$/.test(x)).slice(0, 3000)]);
      timed.forEach((_, k) => plain.delete(k));
      // The times already known for these students (another attempt, Brightspace's own email) stay in the list.
      const had = new Map();
      for (const part of chunk([...timed.keys()], 90))
        for (const x of (await db.prepare("SELECT user_id, at, ats FROM submissions WHERE ou=? AND qi=? AND user_id IN (SELECT value FROM json_each(?))").bind(ou, qi, JSON.stringify(part)).all()).results || []) had.set(String(x.user_id), x);
      await runBatches(db, [
        ...multiInsert(db, "INSERT INTO submissions (ou,qi,user_id,at,ats)", 5, [...timed].map(([u, [c, all]]) => { const h = had.get(u); return [ou, qi, u, c, atsWith(h && h.ats, h && h.at, all, c)]; }),
          "ON CONFLICT(ou,qi,user_id) DO UPDATE SET at=excluded.at, ats=excluded.ats WHERE submissions.at IS NOT excluded.at OR submissions.ats IS NOT excluded.ats"),
        ...multiInsert(db, "INSERT OR IGNORE INTO submissions (ou,qi,user_id,at)", 4, [...plain].map(u => [ou, qi, u, null]))]);
      return json({ ok: true, count: timed.size + plain.size });
    }
    // Current rotating code(s) for quizzes the teacher protects -- the Sync tab writes these into
    // Brightspace each cycle so the live password changes every minute. Returns current + next so a
    // write is valid right up to the tick.
    if (p === "/rotating") {
      // The Sync tab passes {ou, qis:[...]} for ONE course it instructs; only that course's codes return.
      const ou = String(body.ou||"");
      if (!/^\d+$/.test(ou)) return json({ error:"bad course" }, 400);
      if (!me.admin && !(await trustedInstructor(ou))) return json({ error:"Only the professor of this course." }, 403);
      const qis = (Array.isArray(body.qis) ? body.qis : []).map(String).filter(x => /^\d+$/.test(x)).slice(0, 200);
      if (!qis.length) return json({ codes: {} });
      const ph = qis.map(()=>"?").join(",");
      const rows = (await db.prepare(`SELECT qi FROM quizzes WHERE ou=? AND qi IN (${ph})`).bind(ou, ...qis).all()).results;
      const secret = env.ROT_SECRET || env.TEACHER_KEY || "lqz-fallback";
      const b = minuteBucket(), codes = {};
      for (const r of rows) codes[String(r.qi)] = { cur: await rotatingPw(secret, ou, r.qi, b), next: await rotatingPw(secret, ou, r.qi, b + 1), bucket: b };
      return json({ codes });
    }
    // Assistive tools allowed for one student in one course (OSAS accommodation): GET ?ou= lists them,
    // POST {ou, email, tools:[keys]} sets them ([] removes). Only the course's trusted instructor.
    // Exam rules: what students may use in one exam (its own rule) or in every exam of the class (all: the class's
    // rule, and the exams' own rules end). The professor of the class or the admin; one or two row writes.
    if (p === "/rules" && request.method === "POST") {
      const ou = String(body.ou || ""), qi = String(body.qi || ""), all = body.all === true;
      if (!/^\d+$/.test(ou) || (!all && !/^\d+$/.test(qi))) return json({ error: "bad exam" }, 400);
      if (!me.admin && !(await trustedInstructor(ou))) return json({ error: "Only the professor of this course." }, 403);
      const r = ruleOf(body.rules); if (!r) return json({ error: "bad rules" }, 400);
      const why = ruleProblem(r, bsHosts(env)); if (why) return json({ error: why }, 400);
      if (!all && !(await db.prepare("SELECT 1 FROM bs_quizzes WHERE ou=? AND qi=? LIMIT 1").bind(ou, qi).first())) return json({ error: "no such exam" }, 404);
      const js = JSON.stringify(r), by = String(me.id || "admin"), at = now();
      const up = "INSERT INTO quiz_rules (ou,qi,rules,by_teacher,at) VALUES (?,?,?,?,?) ON CONFLICT(ou,qi) DO UPDATE SET rules=excluded.rules,by_teacher=excluded.by_teacher,at=excluded.at";
      if (all) await db.batch([db.prepare(up).bind(ou, "*", js, by, at), db.prepare("DELETE FROM quiz_rules WHERE ou=? AND qi<>'*'").bind(ou)]);
      else await db.prepare(up).bind(ou, qi, js, by, at).run();
      return json({ ok: true, ou, qi: all ? "*" : qi, rules: r, label: RULE_LABEL[r.p] });
    }
    if (p === "/assist") {
      const ou = String((request.method === "POST" ? body.ou : url.searchParams.get("ou")) || "");
      if (!/^\d+$/.test(ou)) return json({ error: "bad course" }, 400);
      if (!me.admin && !(await trustedInstructor(ou))) return json({ error: "Only the professor of this course." }, 403);
      if (request.method !== "POST") return json({ tools: ASSIST_TOOLS, students: (await db.prepare("SELECT email, tools FROM assist WHERE ou=? LIMIT 3000").bind(ou).all()).results.map(r => ({ email: r.email, tools: assistList(r.tools) })) });
      const email = String(body.email || "").trim().toLowerCase();
      if (!email.includes("@") || !(await db.prepare("SELECT 1 FROM roster WHERE ou=? AND email=? LIMIT 1").bind(ou, email).first())) return json({ error: "not a student on this class list" }, 404);
      const tools = assistList(body.tools);
      if (tools.length) await db.prepare("INSERT INTO assist (ou,email,tools,by_teacher,at) VALUES (?,?,?,?,?) ON CONFLICT(ou,email) DO UPDATE SET tools=excluded.tools,by_teacher=excluded.by_teacher,at=excluded.at").bind(ou, email, JSON.stringify(tools), me.id || "admin", now()).run();
      else await db.prepare("DELETE FROM assist WHERE ou=? AND email=?").bind(ou, email).run();
      return json({ ok: true, ou, email, tools });
    }
    // Let a student in WITHOUT LOCKqz (no computer that runs it, a broken laptop; the professor's call,
    // e.g. sitting in the room). The gate grants them Brightspace special access each round like an
    // accommodation, and the professor reads them the code Brightspace currently holds.
    if (p === "/letin") {
      const quiz = String((request.method === "POST" ? body.quiz : url.searchParams.get("quiz")) || "");
      const mq = /^(\d+)-(\d+)$/.exec(quiz); if (!mq) return json({ error: "bad exam" }, 400);
      const ou = mq[1], qi = mq[2];
      if (!me.admin && !(await trustedInstructor(ou))) return json({ error: "Only the professor of this course." }, 403);
      if (request.method === "POST") {
        const email = String(body.email || "").trim().toLowerCase();
        const r = email.includes("@") ? await db.prepare("SELECT user_id FROM roster WHERE ou=? AND email=? AND user_id IS NOT NULL LIMIT 1").bind(ou, email).first() : null;
        if (!r) return json({ error: "not a student on this class list" }, 404);
        if (body.on === false) await db.prepare("DELETE FROM letin WHERE ou=? AND qi=? AND email=?").bind(ou, qi, email).run();
        else await db.prepare("INSERT INTO letin (ou,qi,email,user_id,by_teacher,at) VALUES (?,?,?,?,?,?) ON CONFLICT(ou,qi,email) DO UPDATE SET user_id=excluded.user_id,by_teacher=excluded.by_teacher,at=excluded.at").bind(ou, qi, email, String(r.user_id), String(me.id || "admin"), now()).run();
      }
      const list = (await db.prepare("SELECT email FROM letin WHERE ou=? AND qi=? LIMIT 500").bind(ou, qi).all()).results.map(x => x.email);
      const q = list.length ? await db.prepare("SELECT password, gated, bs_code FROM quizzes WHERE ou=? AND qi=? LIMIT 1").bind(ou, qi).first() : null;
      const rot = !!q && Number(q.gated) === 1 && !!q.bs_code;
      return json({ ok: true, letin: list, code: q ? (rot ? q.bs_code : q.password) || null : null, rotates: rot,
        changes_in: rot ? Math.max(1, Math.ceil(((minuteBucket() + 1) * ROT_MS - Date.now()) / 1000)) : null });
    }
    if (p === "/bs") {
      const cs = (await db.prepare("SELECT ou,name,code,role,synced_at FROM teacher_courses WHERE teacher_id=? AND COALESCE(in_sync,1)<>0 ORDER BY name LIMIT 200").bind(me.id).all()).results;
      // No classes yet (a new professor's first page): the same settings as the full answer, so the dashboard's
      // steps say what is true (exam day, what students can use) before the first sync.
      if (!cs.length) return json({ mail_on: mailOn(env), auto_gate: gateRequired(), remind_3h: remind3h(env), rules_on: rulesOn(env), courses: [] });
      // Passwords, protection state, class lists and who-installed are shown ONLY for courses the
      // caller INSTRUCTS (trusted roster). A seed row (e.g. a student who synced the course first)
      // lists the course and its quizzes, never a class list (H4, FERPA) or a password.
      const own = await trustedOus(cs.map(c => String(c.ou)));
      const ownList = cs.map(c => String(c.ou)).filter(o => own.has(o));
      const sub = "SELECT ou FROM teacher_courses WHERE teacher_id=? AND COALESCE(in_sync,1)<>0";
      const offOus = await classOff(ownList);
      // Emails sent to each class (dashboard: "Email students" done / "Remind the N who haven't") and the
      // class's automatic-reminders switch.
      const mailedAt = new Map(), remOff = new Set();
      for (const part of chunk(ownList, 98)) { const ph = placeholders(part.length);
        (await db.prepare(`SELECT ou, MAX(at) AS at FROM mail_sent WHERE ou IN (${ph}) AND kind IN ('all','missing') GROUP BY ou`).bind(...part).all().catch(() => ({ results: [] }))).results.forEach(r => mailedAt.set(String(r.ou), r.at));
        (await db.prepare(`SELECT ou FROM class_mail WHERE ou IN (${ph}) AND reminders=0`).bind(...part).all().catch(() => ({ results: [] }))).results.forEach(r => remOff.add(String(r.ou))); }
      const roster = [], devs = [], assist = new Map();
      for (const part of chunk(ownList, 98)) {
        const ph = placeholders(part.length);
        (await db.prepare(`SELECT ou,email,tools FROM assist WHERE ou IN (${ph})`).bind(...part).all().catch(() => ({ results: [] }))).results.forEach(a => assist.set(String(a.ou) + "|" + a.email, assistList(a.tools)));
        // Class lists from their snapshots (1 row per course, roster_snap); the roster table only for a
        // course without one. Sorted by name here (ORDER BY name read every row twice).
        const snaps = await rosterSnaps(part), rest = part.filter(o => !snaps.has(o));
        const rows = part.flatMap(o => snaps.get(o) || []);
        if (rest.length) rows.push(...(await db.prepare(`SELECT ou,user_id,name,email,username,role FROM roster WHERE ou IN (${placeholders(rest.length)})`).bind(...rest).all()).results);
        rows.sort((a, b) => binCmp(a.ou, b.ou) || binCmp(a.user_id, b.user_id));
        // As people read a class list: "de la Cruz" among the Ds (not after "Zhang"), "Student 2" before "Student 10".
        rows.sort((a, b) => nameCmp(a.name, b.name) || binCmp(a.name, b.name));
        roster.push(...rows.map(r => ({ ou: r.ou, user_id: r.user_id, name: r.name, email: r.email, username: r.username, role: r.role })));
        // Installed devices by email through devices(student) -- no scan of every device (I-B3). Each
        // distinct email once (the join read every class-list row of every course again).
        const ems = [...new Set(rows.map(r => r.email).filter(e => e != null))];
        // Only devices /password would admit (not revoked, seen in 30 days, confirmed email): liveDevices.
        if (ems.length) devs.push(...await liveDevices(ems));
        // Old installs that typed a name (only while email codes and the fee are off).
        if (!codesOn && !feeOn()) devs.push(...(await db.prepare(`SELECT device_id, lower(student) AS who, platform, version, last_seen FROM devices WHERE lower(student) IN (SELECT lower(name) FROM roster WHERE ou IN (${ph})) AND COALESCE(revoked,0)=0 AND COALESCE(last_seen,installed_at)>?`).bind(...part, new Date(Date.now() - READY_DAYS * 864e5).toISOString()).all()).results);
      }
      // Two plain reads matched here (the LEFT JOIN + ORDER BY read ~4 rows per quiz).
      const lq = new Map((await db.prepare(`SELECT ou,qi,password,lock_id,gated FROM quizzes WHERE ou IN (${sub}) AND qi IS NOT NULL`).bind(me.id).all()).results.map(q => [String(q.ou) + "\u0000" + String(q.qi), q]));
      const bq = (await db.prepare(`SELECT ou,qi,name,active,start_date,end_date,due_date,bs_has_password,bs_password_is_ours,orig,prot_at,unprot_at,sync_err,tool FROM bs_quizzes WHERE ou IN (${sub})`).bind(me.id).all()).results;
      bq.sort((a, b) => binCmp(a.name, b.name));   // the Sync panel's order (sync.js byName)
      const qz = bq.map(b => { const q = lq.get(String(b.ou) + "\u0000" + String(b.qi)); return { ...b, password: q ? q.password : null, lock_id: q ? q.lock_id : null, gated: q ? q.gated : null }; })
        .map(q => own.has(String(q.ou)) ? withOrig(q) : withOrig({ ...q, orig: null, password: null, lock_id: null, gated: null }));
      const by = {}; devs.forEach(d => { (by[d.who] = by[d.who] || []).push(d); });
      // Installed but this term's fee not paid -> "Installed · not paid", never counted ready (the gate's rule).
      const paidSet = feeOn() ? await paidEmails([...new Set(devs.map(d => String(d.who || "").toLowerCase()))]) : null;
      const adminEmails = new Set(((await db.prepare("SELECT lower(email) AS e FROM teachers WHERE role='admin'").all()).results).map(x => x.e));
      // remind_3h: the second reminder (3 hours before) is sent too (EXAM_REMIND_3H). held: the class waits for the professor's
      // own first email before any automatic student email (MAIL_HOLD), so its reminders have not started.
      const held = await heldOus(ownList);
      // Exam rules: the class's ('*') and each exam's own, for the professor's classes only.
      const ruleAt = new Map();
      if (rulesOn(env)) for (const part of chunk(ownList, 98))
        (await db.prepare(`SELECT ou,qi,rules FROM quiz_rules WHERE ou IN (${placeholders(part.length)})`).bind(...part).all().catch(() => ({ results: [] }))).results
          .forEach(r => { const v = ruleOf(r.rules); if (v) ruleAt.set(String(r.ou) + "|" + String(r.qi), v); });
      return json({ mail_on: mailOn(env), auto_gate: gateRequired(), remind_3h: remind3h(env), rules_on: rulesOn(env), courses: cs.map(c => ({ ...c, roster_hidden: !own.has(String(c.ou)), off: offOus.has(String(c.ou)), mailed_at: mailedAt.get(String(c.ou)) || null, reminders: !remOff.has(String(c.ou)), held: held.has(String(c.ou)), rules: ruleAt.get(String(c.ou) + "|*") || null,
        // Everyone LOCKqz locks: Learners AND TAs (any non-instructor role). The admin is the one
        // exempt person (developer mode), so he is never listed as someone who must install.
        students: roster.filter(r => r.ou === c.ou && takesQuizzes(r.role) && !adminEmails.has((r.email||"").toLowerCase())).map(r => {
          const d = by[(r.email||"").toLowerCase()] || by[(r.name||"").toLowerCase()] || [];
          const installed = d.length > 0, paid = !paidSet || paidSet.has(String(r.email||"").toLowerCase());
          return { name:r.name, email:r.email, assist: assist.get(String(r.ou) + "|" + String(r.email||"").toLowerCase()) || [], ta: !/learner|student/i.test(r.role||""), installed, paid, ready: installed && paid, platform: d[0]?.platform||null, last_seen: d[0]?.last_seen||null }; }),
        // has_own_password: the professor's own Brightspace password is on it and LOCKqz does not hold the exam (yet).
        // tool: another exam tool runs it (examTool); LOCKqz stays off for it.
        quizzes: qz.filter(q => q.ou === c.ou).map(q => ({ ...q, rules: ruleAt.get(String(q.ou) + "|" + String(q.qi)) || null, has_own_password: Number(q.bs_has_password) === 1 && Number(q.bs_password_is_ours) !== 1 && !q.lock_id && !examTool(q.name, q.tool), tool: examTool(q.name, q.tool) })) })) });
    }

    // Which events (events.quiz_id = "<ou>-<qi>") belong to the caller? Those of the courses they
    // INSTRUCT on a trusted roster (a seed row grants nothing), protect as a whole course, or hold
    // quizzes in. Read as quiz_id RANGES per course through the events(quiz_id, event) index, over the
    // last 30 days (H11: no scan of the whole events table).
    // FERPA: only courses the caller instructs NOW (trusted roster). A quiz or course row the caller made
    // earlier (e.g. a co-instructor since removed from the class list, or a TA re-roled) grants nothing.
    async function scopeOus() {
      const mo = myOusSql();
      return (await db.prepare(`SELECT DISTINCT ou FROM (${mo.sql})`).bind(...mo.args).all()).results.map(r => String(r.ou)).filter(o => /^\d+$/.test(o));
    }
    const rangeSql = (n, col = "quiz_id") => "(" + Array(n).fill(`(${col}>=? AND ${col}<?)`).join(" OR ") + ")";
    const rangeArgs = list => list.flatMap(o => [o + "-", o + "."]);
    const SCOPE_DAYS = 30;

    if (p === "/roster") {
      if (me.admin) return json({ devices: (await db.prepare("SELECT device_id,student,platform,version,installed_at,last_seen FROM devices ORDER BY last_seen DESC LIMIT 5000").all()).results });
      const since = new Date(Date.now() - SCOPE_DAYS * 86400000).toISOString(), seen = new Map();
      for (const part of chunk(await scopeOus(), 45))
        for (const d of (await db.prepare(`SELECT d.device_id,d.student,d.platform,d.version,d.installed_at,d.last_seen FROM devices d WHERE d.device_id IN (SELECT device_id FROM events WHERE ${rangeSql(part.length)} AND ts>?)`).bind(...rangeArgs(part), since).all()).results) seen.set(d.device_id, d);
      return json({ devices: [...seen.values()].sort((a, b) => String(b.last_seen||"").localeCompare(String(a.last_seen||""))) });
    }
    if (p === "/sessions") {
      const quiz = url.searchParams.get("quiz");
      const since = new Date(Date.now() - SCOPE_DAYS * 86400000).toISOString();
      const COLS = "id,device_id,student,quiz_id,event,detail,ts";
      // ?quiz= "<ou>-<qi>" (one quiz) or "<ou>" (its course); anything else matches nothing.
      const qOu = quiz ? (String(quiz).match(/^(\d+)(?:-\d+)?$/) || [])[1] : null;
      if (quiz && !qOu) return json({ events: [] });
      let ous = me.admin ? null : await scopeOus();
      if (qOu && ous && !ous.includes(qOu)) return json({ events: [] });
      if (qOu) ous = [qOu];
      let rows;
      if (!ous) rows = (await db.prepare(`SELECT ${COLS} FROM events WHERE ts>? ORDER BY id DESC LIMIT 500`).bind(since).all()).results;
      else {
        rows = [];
        const exact = quiz && /^\d+-\d+$/.test(quiz);
        // One bounded read per class (its own events through the quiz index, newest 500), never a walk over
        // every school-wide event: the cost depends on the class, not on how many events LOCKqz holds.
        const one = `SELECT * FROM (SELECT ${COLS} FROM events WHERE quiz_id>=? AND quiz_id<? AND ts>? ORDER BY +id DESC LIMIT 500)`;
        if (exact) rows.push(...(await db.prepare(`SELECT ${COLS} FROM events WHERE quiz_id=? AND ts>? ORDER BY id DESC LIMIT 500`).bind(quiz, since).all()).results);
        else for (const part of chunk(ous, 20)) rows.push(...(await db.prepare(part.map(() => one).join(" UNION ALL ")).bind(...part.flatMap(o => [o + "-", o + ".", since])).all()).results);
        rows.sort((a, b) => b.id - a.id); rows = rows.slice(0, 500);
      }
      return json({ events: rows.map(({ id, ...r }) => r) });
    }
    if (p === "/live") {
      const quiz = url.searchParams.get("quiz");
      if (!quiz) return json({ error: "quiz id required" }, 400);
      const _ou0 = String(quiz).split("-")[0];
      // Only the course's trusted instructor (or the admin) -- never a seed row in teacher_courses.
      if (!me.admin && !(await trustedInstructor(_ou0))) return json({ error: "not your course" }, 403);
      const STALE = STALE_MS, nowMs = Date.now(), age = t => t ? (nowMs - Date.parse(t)) : null;
      // "<ou>-<qi>" = one quiz (exact match, uses the index); "<ou>" = every quiz of the course (range).
      const exact = /^\d+-\d+$/.test(quiz), courseWide = /^\d+$/.test(quiz);
      if (!exact && !courseWide) return json({ quiz, now: now(), stale_ms: STALE, rows: [] });
      // Shared answer (see LIVE_MEM): at most one computation per quiz per LIVE_TTL ms.
      const TTL = Number(env.LIVE_CACHE_MS ?? 8000), ck = liveKey(quiz, codesOn);
      const cacheHdr = { "Content-Type": "application/json", ...CORS };
      if (TTL > 0) {
        const m = LIVE_MEM.get(ck);
        if (m && nowMs - m.at < TTL && nowMs >= m.at) return new Response(m.body, { headers: cacheHdr });
        try { if (typeof caches !== "undefined" && caches.default) { const hit = await caches.default.match(liveCacheReq(await cacheBase(), ck)); if (hit) { const at = Number(hit.headers.get("X-LQ-At")) || nowMs;   // an answer keeps its own age: never older than TTL
            if (nowMs - at < TTL && nowMs >= at) { const b = await hit.text(); LIVE_MEM.set(ck, { at, body: b }); return new Response(b, { headers: cacheHdr }); } } } } catch {}
      }
      const liveOut = await (async () => {
      const qc = col => exact ? { sql: `${col}=?`, args: [quiz] } : { sql: `${col}>=? AND ${col}<?`, args: [quiz + "-", quiz + "."] };
      const lc = qc("l.quiz_id"), ec = qc("e.quiz_id");
      // Lock rows only: each carries its device's student/platform/student_verified (migrate_029). A row
      // written before that copy existed (sv NULL) reads its device row instead, as before.
      const locks = (await db.prepare(`SELECT l.device_id,l.quiz_id,l.last_lock,l.locked_at,l.helper_seen,l.ext_seen,l.signed,l.ip,l.student,l.platform,l.sv AS student_verified,(l.sv IS NULL) AS nocopy FROM locks l WHERE ${lc.sql}`).bind(...lc.args).all()).results;
      const noCopy = [...new Set(locks.filter(l => Number(l.nocopy) === 1).map(l => l.device_id))];
      if (noCopy.length) {
        const dm = new Map((noCopy.length <= 100
          ? await db.prepare("SELECT device_id, student, platform, student_verified FROM devices WHERE device_id IN (SELECT value FROM json_each(?))").bind(JSON.stringify(noCopy)).all()
          : await db.prepare(`SELECT d.device_id, d.student, d.platform, d.student_verified FROM locks l JOIN devices d ON d.device_id=l.device_id WHERE ${lc.sql} AND l.sv IS NULL`).bind(...lc.args).all()).results.map(d => [d.device_id, d]));
        for (const l of locks) if (Number(l.nocopy) === 1) { const d = dm.get(l.device_id); l.student = d ? d.student : null; l.platform = d ? d.platform : null; l.student_verified = d ? d.student_verified : null; }
      }
      // ONE pass over this quiz's events: tamper, developer-mode lock claims, and every unlock / gap.
      // Index events(quiz_id, event): only these event rows are read (course-wide: quiz_id range).
      const evs = (await db.prepare(`SELECT e.device_id,e.quiz_id,e.event,e.detail,e.ts,d.student,d.platform,d.student_verified FROM events e LEFT JOIN devices d ON d.device_id=e.device_id WHERE ${ec.sql} AND ${exact ? "e.event" : "+e.event"} IN ('tamper','dev_lock','unlock','auto_unlock','lock_gap','vm') ORDER BY e.ts`).bind(...ec.args).all()).results;
      const tamp = new Set(), devClaim = new Set(), vmDev = new Set(), incidents = new Map();
      for (const e of evs) {
        if (e.event === "tamper") tamp.add(e.device_id);
        else if (e.event === "dev_lock") devClaim.add(e.device_id);
        else if (e.event === "vm") vmDev.add(e.device_id + "|" + e.quiz_id);   // refused: inside a virtual machine
        else { const k = e.device_id + "|" + e.quiz_id; if (!incidents.has(k)) incidents.set(k, []); incidents.get(k).push(e); }
      }
      // Developer mode: only the admin's own Mac may hold a lock without blocking AI. A dev claim
      // from any other device is a modified client -> tamper (never admitted).
      const adminEm = new Set(((await db.prepare("SELECT lower(email) AS e FROM teachers WHERE role='admin'").all()).results).map(x => x.e));
      // Quiz windows (Brightspace start/end) for this course.
      const win = new Map(((await db.prepare(`SELECT qi,start_date,end_date,prot_at,unprot_at FROM bs_quizzes WHERE ou=?${exact ? " AND qi=?" : ""}`).bind(_ou0, ...(exact ? [quiz.split("-")[1]] : [])).all()).results).map(w => [String(w.qi), w]));
      const ms0 = v => { const x = v ? Date.parse(v) : NaN; return isNaN(x) ? null : x; };
      win.forEach(w => { w._s = ms0(w.start_date); w._e = ms0(w.end_date); });   // parsed once (CPU: 10 ms on Workers Free)
      const startOf = qi => { const w = win.get(qi); return w ? w._s : null; };
      const endOf = qi => { const w = win.get(qi); return w ? w._e : null; };
      const started = qi => { const s = startOf(qi); return s === null || nowMs >= s; };   // not before scheduled start
      const inWindow = (ts, qi) => { const t = Date.parse(ts), s = startOf(qi), e = endOf(qi); return !isNaN(t) && (s === null || t >= s) && (e === null || t <= e); };
      const rows = [], lockedKeys = new Set();
      for (const l of locks) {
        lockedKeys.add(l.device_id + "|" + l.quiz_id);
        const a = age(l.last_lock), h = age(l.helper_seen), e = age(l.ext_seen);
        let status = "locked";
        const dev = devClaim.has(l.device_id);
        if (tamp.has(l.device_id) || (dev && !adminEm.has(String(l.student||"").toLowerCase()))) status = "tamper";
        else if (vmDev.has(l.device_id + "|" + l.quiz_id)) status = "vm";   // never admitted by the gate (not "locked")
        else if (a !== null && a > STALE) {
          // "helper_killed" needs PROOF: the agent kept reporting after the helper went silent. A wifi
          // drop silences both -> "dark" (never treated as cheating; access is kept).
          const helperDown = h === null || h > STALE, extDown = e === null || e > 720000;   // the agent reports only while it cannot reach the helper
          const agentAfterHelper = e !== null && (h === null || e < h - 30000);
          status = helperDown && agentAfterHelper ? "helper_killed" : (extDown && !helperDown ? "browser_closed" : "dark");
        }
        else if (dev) status = "developer";
        rows.push({ device_id:l.device_id, student:l.student||null, platform:l.platform||null, status, last_lock:l.last_lock, age_ms:a, verified: Number(l.signed) === 1, ip: l.ip||null, sv: Number(l.student_verified) === 1, _q: l.quiz_id, _at: l.locked_at || null });
      }
      // Devices that unlocked and hold no lock now.
      for (const [k, list] of incidents) {
        if (lockedKeys.has(k)) continue;
        const u = list.filter(e => e.event === "unlock" || e.event === "auto_unlock").pop();
        if (!u) continue;
        rows.push({ device_id:u.device_id, student:u.student||null, platform:u.platform||null, status:"done", sv: Number(u.student_verified) === 1, _q: u.quiz_id });
      }
      // A student is admitted ONLY when LOCKqz is holding a fresh, device-signed lock (status "locked",
      // verified). The gate loop reads r.eligible + r.user_id to grant/revoke Brightspace special access.
      rows.forEach(r => { r.eligible = (started(r._q.split("-")[1]) && (r.status === "locked" || r.status === "developer") && r.verified === true); });
      // Resolve each locked device to a Brightspace user_id, by email OR name OR username, from THIS
      // course's roster only (one query, no per-student bound params -> no D1 100-param limit).
      // Only the roster rows we need: by email through the email index (emails are stored lowercase).
      // The whole-course scan is a fallback only for old installs that typed a name (codes off).
      const whoList = [...new Set(rows.map(r => String(r.student||"").toLowerCase()).filter(Boolean))];
      const byMail = whoList.filter(w => w.includes("@"));
      // The course's class-list snapshot (1 row, see roster_snap) answers both; the roster table only
      // when the course has no snapshot.
      const wholeCourse = !codesOn && whoList.some(w => !w.includes("@"));
      const snap = byMail.length || wholeCourse ? (await rosterSnaps([_ou0])).get(_ou0) : null;
      let rl;
      if (snap) { const want = new Set(byMail);
        rl = snap.filter(x => wholeCourse || (x.email != null && want.has(x.email))).map(x => ({ e: wholeCourse ? sqlLower(x.email) : x.email, n: sqlLower(x.name), u: sqlLower(x.username), display: x.name, user_id: x.user_id })); }
      else {
        rl = byMail.length ? (await db.prepare("SELECT email AS e, lower(name) AS n, lower(username) AS u, name AS display, user_id FROM roster WHERE email IN (SELECT value FROM json_each(?)) AND ou=?").bind(JSON.stringify(byMail), _ou0).all()).results : [];
        if (wholeCourse)
          rl = (await db.prepare("SELECT lower(email) AS e, lower(name) AS n, lower(username) AS u, name AS display, user_id FROM roster WHERE ou=?").bind(_ou0).all()).results;
      }
      const byEmail = {}, byName = {}, byUser = {};
      rl.forEach(x => { if (x.e) byEmail[x.e] = x; if (x.n) byName[x.n] = x; if (x.u) byUser[x.u] = x; });
      rows.forEach(r => {
        // Once email codes are on, only a CONFIRMED email (typed code) admits a student.
        if (codesOn && !r.sv) { r.user_id = null; r.email = null; r.unverified = true; return; }
        const who = String(r.student||"").toLowerCase();
        const hit = byEmail[who] || byName[who] || byUser[who];
        if (hit) { r.user_id = hit.user_id || null; if (hit.display) r.student = hit.display; }
        r.email = who.includes("@") ? who : (hit && hit.e) || null;
      });
      // Student fee: the gate never admits an unpaid student (no Brightspace user -> no special access),
      // so a quiz password passed on by a paid classmate is useless to them.
      // Rows with an email but no class-list match are marked too: the Sync tab may resolve them itself.
      if (feeOn()) { const okPaid = await paidEmailsCached(rows.map(r => r.email), quiz);
        rows.forEach(r => { if ((r.user_id || r.email) && !okPaid.has(String(r.email||"").toLowerCase())) { r.user_id = null; r.eligible = false; r.unpaid = true; } }); }
      // Server-confirmed submissions (reported by the professor's trusted Sync session), with the time
      // Brightspace says each student completed (C5). Any unlock -- or a period the helper went dark --
      // inside the quiz window and BEFORE that completion is "left_early" (red: AI may have been open),
      // even after the student submits and even if a later lock re-created the lock row: the events
      // stay, so neither a re-lock nor a submission can hide it. Re-admission: a flagged student who
      // is locked again stays eligible (the gate admits them) but stays red for the professor.
      // Clean: the agent's own "quiz_submitted" unlock (only while the Sync tab is not reporting
      // submissions for this quiz, or for 2 minutes until its report arrives). The helper's failsafe
      // cap is red only inside the window before submission; after the window it is not flagged.
      const subRows = (await db.prepare(`SELECT qi,user_id,at,ats FROM submissions WHERE ou=?${exact ? " AND qi=?" : ""}`).bind(_ou0, ...(exact ? [quiz.split("-")[1]] : [])).all()).results;
      const subs = new Map(subRows.map(x => [String(x.qi) + ":" + String(x.user_id), x.at]));
      // Every attempt's completion (ms, oldest first): an unlock is matched with the attempt of the lock it ended. Read
      // only for a student whose unlocks need it, once (CPU: Workers Free).
      const subAts = new Map(subRows.filter(x => x.ats).map(x => [String(x.qi) + ":" + String(x.user_id), x.ats])), allMemo = new Map();
      const subAll = key => { if (allMemo.has(key)) return allMemo.get(key);
        let a = []; try { a = JSON.parse(subAts.get(key) || "[]"); } catch {}
        const ms = new Set(); for (const t of [...(Array.isArray(a) ? a : []), subs.get(key)]) { const x = Date.parse(String(t || "")); if (!isNaN(x)) ms.add(x); }
        const out = [...ms].sort((x, y) => x - y); allMemo.set(key, out); return out; };
      const subsFor = new Set([...subs.keys()].map(x => x.split(":")[0]));
      const reasonOf = e => { let d = null; try { d = JSON.parse(e.detail); } catch { d = e.detail; }
        const r = d && typeof d === "object" ? d.reason : (typeof d === "string" ? d : null);
        return typeof r === "string" && r ? r.slice(0, 40) : null; };
      // When the lock an unlock ended began (its event keeps it from 24 Nov 2026), in ms; NaN when not known.
      const beganOf = e => { if (e.event !== "unlock") return NaN; try { const d = JSON.parse(e.detail); return d && typeof d === "object" && d.began ? Date.parse(d.began) : NaN; } catch { return NaN; } };
      // An unlock the server let stand because that lock never held an attempt: its computer saw no attempt page of the
      // exam during it (no_attempt: the student only looked at the exam's start page), or was never given the exam's
      // LOCKqz password (no_password). AI was not open during an attempt, so it is not "AI unblocked before submitting".
      const noAttempt = e => { if (e.event !== "unlock") return false; try { const d = JSON.parse(e.detail); return !!d && typeof d === "object" && (d.ended === "no_attempt" || d.ended === "no_password"); } catch { return false; } };
      // A gap spans from when the helper went silent (detail.from) to when it came back (ts).
      const whenOf = e => { if (e.event === "lock_gap") { try { const f = JSON.parse(e.detail).from; if (f && !isNaN(Date.parse(f))) return f; } catch {} } return e.ts; };
      const overlaps = (e, qi) => { const f = Date.parse(whenOf(e)), t = Date.parse(e.ts), s = startOf(qi), en = endOf(qi); return !isNaN(t) && (s === null || t >= s) && (en === null || f <= en); };
      rows.forEach(r => {
        const qi = r._q.split("-")[1];
        const key = qi + ":" + String(r.user_id);
        const submitted = !!(r.user_id && subs.has(key));
        const doneAt = submitted ? Date.parse(subs.get(key)) : NaN, used = new Set();
        const inc = (incidents.get(r.device_id + "|" + r._q) || []).filter(e => {
          const w = whenOf(e);
          if (!overlaps(e, qi)) return false;
          if (noAttempt(e)) return false;
          const clean = e.event === "unlock" && reasonOf(e) === "quiz_submitted";
          const unexp = e.event === "unlock" && /"unexpected":true/.test(String(e.detail || ""));
          // Completion time unknown (old Sync tab): the submission itself is the proof (pre-C5 rule).
          // A "quiz_submitted" unlock is clean only if it came AFTER Brightspace's completion time (60 s
          // slack for clocks): the reason is chosen by the student's own agent (any navigation to the
          // quiz list / a submissions page sends it, and so does a local /unlock call).
          // An exam taken more than once: an unlock whose lock's start is known is matched with the attempt of that
          // lock, the first completion from its start on (60 s for clocks) that no earlier unlock of this computer was
          // matched with (events come in time order); none = the attempt it ended has no completion (yet), as for a first
          // attempt below.
          const began = beganOf(e);
          const doneAll = submitted && !isNaN(began) ? subAll(key) : [];
          const c = doneAll.find(x => x >= began - 60000 && !used.has(x));
          if (c !== undefined) {
            const early = Date.parse(w) < c - (clean ? 60000 : 0);
            if (!early) used.add(c);
            return early;
          }
          if (submitted && !doneAll.length) return !isNaN(doneAt) && Date.parse(w) < doneAt - (clean ? 60000 : 0);
          // A local unlock the server did not expect stays red when Brightspace has no completion for the
          // student (even if the Sync tab reports no submissions for this quiz); 2 minutes for a report to arrive.
          return !(clean && (nowMs - Date.parse(e.ts) < 120000 || (!subsFor.has(qi) && !unexp)));
        });
        if (submitted) r.submitted = true;
        // Dark lock + Brightspace completion while dark: the laptop was online enough to submit, so the
        // helper was stopped (not a wifi drop). Red, even with no unlock event.
        if (submitted && !isNaN(doneAt) && (r.status === "dark" || r.status === "helper_killed") && r.last_lock && Date.parse(r.last_lock) + STALE < doneAt) {
          r.status = "left_early"; r.reason = "went_dark"; r.flagged_at = r.last_lock; return; }
        // Opened again after its own computer reported the attempt submitted (and Brightspace has no completion
        // at or before that report): the "submitted" was not a submission. Red from the new lock on.
        if (r._at && r.status !== "tamper" && r.status !== "vm") {
          const at = Date.parse(r._at);
          const claim = (incidents.get(r.device_id + "|" + r._q) || []).filter(e => e.event === "unlock" && reasonOf(e) === "quiz_submitted" && Date.parse(e.ts) < at && overlaps(e, qi)).pop();
          if (claim && !(submitted && !isNaN(doneAt) && doneAt <= Date.parse(claim.ts) + 60000)) {
            r.status = "left_early"; r.reason = "reopened"; r.flagged_at = r._at; r.submitted = submitted; return; }
        }
        if (!inc.length) return;
        if (r.status === "locked" || r.status === "done" || r.status === "browser_closed") {
          const last = inc[inc.length - 1];
          r.status = "left_early"; r.submitted = submitted;
          r.reason = last.event === "lock_gap" ? "went_dark" : /"unexpected":true/.test(String(last.detail || "")) && reasonOf(last) === "quiz_submitted" ? "unverified" : (reasonOf(last) || (last.event === "auto_unlock" ? "cap" : "unlock"));
          r.flagged_at = whenOf(last);
        }
      });
      // Students the professor let in without LOCKqz: the gate grants them access like an accommodation.
      // Never fails the gate: before migrate_038 is applied the table is simply absent.
      let letin = [];
      if (exact) try { letin = (await db.prepare("SELECT email, user_id FROM letin WHERE ou=? AND qi=? LIMIT 500").bind(_ou0, quiz.split("-")[1]).all()).results; } catch { letin = []; }
      // Brightspace shows a completed attempt, made while LOCKqz's password was on the exam (prot_at .. unprot_at),
      // by a student LOCKqz never locked for it and the professor did not let in: they entered it on a computer
      // LOCKqz was not locking. Red ("no_lqz"), with Brightspace's completion time.
      if (exact) {
        const qi0 = quiz.split("-")[1], w0 = win.get(qi0), on = w0 && w0.prot_at ? Date.parse(w0.prot_at) : NaN, off = w0 && w0.unprot_at ? Date.parse(w0.unprot_at) : NaN;
        const done0 = [...subs].filter(([k, at]) => k.split(":")[0] === qi0 && at && !isNaN(on) && Date.parse(at) >= on && (isNaN(off) || Date.parse(at) <= off));
        if (done0.length) {
          const haveU = new Set(rows.map(r => String(r.user_id || "")).filter(Boolean)), haveS = new Set(rows.flatMap(r => [r.student, r.email]).filter(Boolean).map(x => String(x).toLowerCase()));
          letin.forEach(x => { if (x.user_id) haveU.add(String(x.user_id)); if (x.email) haveS.add(String(x.email).toLowerCase()); });
          const ros = (await rosterSnaps([_ou0])).get(_ou0) || (await db.prepare("SELECT user_id, name, email, username, role FROM roster WHERE ou=? AND user_id IN (SELECT value FROM json_each(?))").bind(_ou0, JSON.stringify(done0.map(([k]) => k.split(":")[1]))).all()).results;
          const byU = new Map(ros.map(x => [String(x.user_id), x]));
          for (const [k, at] of done0) {
            const u = k.split(":")[1], x = byU.get(u);
            if (!x || haveU.has(u) || [x.email, x.name, x.username].some(y => y && haveS.has(String(y).toLowerCase()))) continue;
            rows.push({ device_id: null, student: x.name || x.email || u, email: x.email || null, user_id: u, platform: null, status: "no_lqz", submitted: true, flagged_at: at, eligible: false, _q: quiz });
          }
        }
      }
      rows.forEach(r => { delete r._q; delete r._at; });
      return { quiz, now: now(), stale_ms: STALE, rows, letin: letin.map(x => String(x.user_id || "")).filter(Boolean), letin_emails: letin.map(x => x.email) };
      })();
      const bodyStr = JSON.stringify(liveOut);
      if (TTL > 0) {
        LIVE_MEM.set(ck, { at: nowMs, body: bodyStr });
        if (LIVE_MEM.size > 500) LIVE_MEM.delete(LIVE_MEM.keys().next().value);
        try { if (typeof caches !== "undefined" && caches.default) await caches.default.put(liveCacheReq(await cacheBase(), ck), new Response(bodyStr, { headers: { "Content-Type": "application/json", "X-LQ-At": String(nowMs), "Cache-Control": `max-age=${Math.max(1, Math.round(TTL / 1000))}` } })); } catch {}
      }
      return new Response(bodyStr, { headers: cacheHdr });
    }

    return json({ error: "not found", path: p }, 404);
  } catch (e) {
    // Free-plan D1 daily write cap: a clean, retryable answer (apps retry quietly; nobody sees a popup).
    if (/exceeded D1|row write limit|daily .*limit/i.test(String(e))) return json({ error: "server_busy", retry_minutes: 30 }, 503);
    return json({ error: String(e) }, 500);
  }
}
