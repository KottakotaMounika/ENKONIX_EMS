# ENKONIX EMS — AI Model & Provider Comparison

**Research Date:** December 24, 2026  
*Note: API pricing changes frequently. Rates below reflect published pay-as-you-go tiers per 1 million (1M) tokens as of the research period.*

## 1. Provider Comparison Matrix

| Criteria | Google Gemini (2.5 Flash / Pro) | OpenAI (GPT-4o mini / GPT-4o / 4.1) | Anthropic Claude (Haiku / Sonnet / Opus) | Open-Source (Llama, etc.) |
|---|---|---|---|---|
| **Response Quality** | High (Pro excels at reasoning) | High | Very High (Sonnet/Opus excel at nuance) | Good (depends on model size) |
| **Context Window** | 1M+ tokens | 128K–1M tokens | 200K+ tokens | 8K–128K tokens |
| **API Pricing (per 1M tokens)** | Pro: ~$1.25 in / ~$10.00 out (Cached ~$0.125). Flash: significantly lower economy tier | GPT-4o mini: ~$0.15 in / ~$0.60 out. GPT-4o/4.1: ~$2.50 in / ~$10.00 out | Haiku: ~$0.10–$0.50 in / ~$0.50–$2.50 out. Sonnet: ~$2.00 in / ~$10.00 out | Infra cost only (GPU/hosting) |
| **Integration w/ Firebase** | **Best** (native Google Cloud / Vertex AI / Secret Manager ecosystem) | Good (REST/SDK) | Good (REST/SDK) | High complexity (self-hosting) |
| **Data Privacy** | Enterprise no-training guarantee on Vertex AI / paid API | Enterprise no-training on API | Enterprise no-training on API | Full self-hosted control |
| **Tool Calling & JSON** | Strong | Strong | Strong | Variable |

## 2. Primary Recommendation for ENKONIX
- **Primary Provider:** **Google Gemini (via Vertex AI / Paid Gemini API)** — seamless Firebase/GCP integration, IAM & Secret Manager compatibility, massive context window for HR policies, and strong price-performance with **Gemini 2.5 Flash** as default workhorse and **Gemini 2.5 Pro** for complex reasoning.
- **Secondary / Alternative:** **OpenAI GPT-4o mini** (`~$0.15/$0.60` per 1M tokens) for ultra-low-cost high-volume tasks, or **Anthropic Claude Sonnet** for nuanced policy/review writing.

## 3. Feature-by-Feature Model Selection

| EMS Module | AI Use Case | Recommended Model | Alternative | Why |
|---|---|---|---|---|
| HR Chatbot | Policy Q&A + Tool Calling | Gemini 2.5 Flash | GPT-4o mini | Fast, cheap, strong tool calling |
| RAG Policy Assistant | Long HR handbook Q&A | Gemini 2.5 Flash + Embeddings | Gemini 2.5 Pro | 1M context + caching |
| Resume Parsing (Future) | Structured extraction | Gemini 2.5 Flash | GPT-4o mini | Cheap structured JSON output |
| Attendance Anomaly Detection | Late/absent patterns | **Statistical ML / Rules** (No LLM) | Isolation Forest | Deterministic, accurate, zero token cost |
| Payroll Explanation | Explain payslip items | Gemini 2.5 Flash | Claude Haiku | Clear explanations; math stays deterministic |
| Performance Summarization | Review drafts | Gemini 2.5 Pro | Claude Sonnet | Nuanced professional writing |
| Task Generation | Draft descriptions/summaries | Gemini 2.5 Flash | GPT-4o mini | Low latency, low cost |
| Smart Reports | NL → predefined tool calls | Gemini 2.5 Flash | GPT-4o mini | Reliable structured tool calling |
| Meeting Summarization | Notes + action items | Gemini 2.5 Flash | Claude Sonnet | Long context handling |
| Predictive Analytics | Attrition/forecasting | **Conventional ML** (scikit-learn/XGBoost) | — | LLMs are unsuitable for tabular forecasting |

## 4. Estimated Monthly AI Cost Scenarios (Illustrative)
Assuming **Hybrid RAG + Tool-Calling Chatbot** using a Flash/mini-tier model (~$0.15–$0.30/1M input, ~$0.60–$1.20/1M output) with caching:
- **100 Employees** (~50 queries/emp/mo = 5K queries): **$5 – $25 / month** (API + minimal Cloud Functions).
- **500 Employees** (25K queries/mo): **$25 – $100 / month**.
- **1,000 Employees** (50K queries/mo): **$50 – $200 / month**.
*(Excludes heavy video/audio transcription and enterprise Vertex AI dedicated throughput.)*
