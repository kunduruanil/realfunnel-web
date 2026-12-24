import "server-only";

/**
 * Optional retrieval (RAG) for the avatar, kept off until the embedding model is confirmed in the Bedrock model catalog
 * (Titan Text Embeddings V2 or Nova Multimodal Embeddings). With ENABLE_BEDROCK_RAG unset or "false" this returns
 * at once and loads nothing, so it costs no time.
 *
 * To turn it on later: embed the website pages and project documents once, store the vectors (for example in a JSON
 * file or a vector store), then here embed the question with BEDROCK_EMBEDDING_MODEL_ID and return the closest passages.
 */
let warned = false;

export async function retrieveContext(question: string): Promise<string> {
  if (process.env.ENABLE_BEDROCK_RAG !== "true" || !question) return "";
  if (!warned) {
    warned = true;
    console.warn("ENABLE_BEDROCK_RAG is true, but no document index is set up yet. Answering without retrieval.");
  }
  return "";
}
