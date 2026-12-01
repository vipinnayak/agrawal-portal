// Test AI & Automation detection
const AI_PATTERNS = [
  { tool: "Claude (Anthropic)", regex: /\b(claude|anthropic|claude\s*3|claude\s*sonnet|claude\s*opus)\b/i, icon: "🟣" },
  { tool: "ChatGPT / OpenAI", regex: /\b(chatgpt|gpt[\s-]*[34]|gpt4|gpt3|openai|gpt)\b/i, icon: "🟢" },
  { tool: "Google Gemini", regex: /\b(gemini|google\s*gemini|bard)\b/i, icon: "🔵" },
  { tool: "Microsoft Copilot", regex: /\b(copilot|github\s*copilot|ms\s*copilot)\b/i, icon: "🟧" },
  { tool: "DeepSeek / Perplexity", regex: /\b(deepseek|perplexity)\b/i, icon: "⚪" },
  { tool: "Prompting / LLM", regex: /\b(prompting|prompt\s*engineering|prompts?|llms?|large\s*language\s*model)\b/i, icon: "💡" },
  { tool: "Automation", regex: /\b(automation|automated|automate|automating)\b/i, icon: "⚙️" },
  { tool: "Artificial Intelligence (General)", regex: /\b(artificial\s*intelligence|\bai\b|a\.i\.)\b/i, icon: "🤖" },
];

const isAiUsageQuery = (text = "") => {
  const q = (text || "").toLowerCase().trim();
  const hasAiWord = /\b(ai|a\.i\.)\b/i.test(q);
  const hasAiContext = /\b(use|uses|using|used|task|tasks|description|descriptions|work|working|prompt|prompts|prompting|tool|tools|mention|mentions|mentioned)\b/i.test(q);
  return (
    /\b(claude|chatgpt|gemini|copilot|anthropic|deepseek|perplexity|gpt)\b/i.test(q) ||
    (hasAiWord && hasAiContext) ||
    q.includes("artificial intelligence") ||
    q.includes("prompting") ||
    /\b(llm|llms)\b/i.test(q) ||
    /\b(automation|automated|automate|automating)\b/i.test(q)
  );
};

const testQueries = [
  "Uses of AI and claude in task decsription",
  "Uses of AI, Claude & Automation in task descriptions",
  "Show automation in task descriptions",
  "Automated tasks in daily working",
  "Who did automation work?",
];

console.log("--- Query Routing Tests ---");
testQueries.forEach(tq => {
  console.log(`"${tq}" => isAiUsageQuery: ${isAiUsageQuery(tq)}`);
});

const sampleTasks = [
  "Drafted tax appeal letter using Claude 3.5 Sonnet",
  "Created automation script for GST 2B reconciliation in Excel",
  "Automated tally bank statement vouchers import",
  "Used ChatGPT prompt for transfer pricing documentation summary",
  "Regular tally vouching and cash verification",
];

console.log("\n--- Task Description Matching Tests ---");
sampleTasks.forEach(task => {
  let matched = null;
  for (const p of AI_PATTERNS) {
    if (p.regex.test(task)) {
      matched = p;
      break;
    }
  }
  let highlighted = task.replace(/(claude|chatgpt|gemini|copilot|prompt|openai|\bai\b|automation|automated|automate|automating)/gi, "**$1**");
  console.log(`Task: "${task}"\n  -> Matched: ${matched ? matched.tool + " " + matched.icon : "None"}\n  -> Highlighted: "${highlighted}"`);
});
