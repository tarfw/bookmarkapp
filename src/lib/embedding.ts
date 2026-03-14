import { env, AutoTokenizer, AutoModel } from '@huggingface/transformers';

// Configure Transformers.js for browser
env.allowLocalModels = false;
env.useBrowserCache = true;
// @ts-ignore - remoteModels might not be in type definitions
env.remoteModels = true;

// Use BGE-small model - open access, no authentication required
// Good balance of speed and quality for embeddings
const MODEL_ID = 'Xenova/bge-small-en-v1.5';

let tokenizer: any = null;
let model: any = null;
let isInitializing = false;
let initPromise: Promise<void> | null = null;

// Prefixes for different tasks (EmbeddingGemma requires task-specific prefixes)
const PREFIXES = {
  query: 'task: search result | query: ',
  document: 'title: none | text: ',
};

/**
 * Initialize the embedding model (lazy loading)
 */
export async function initEmbeddingModel() {
  if (tokenizer && model) {
    return;
  }

  if (isInitializing && initPromise) {
    return initPromise;
  }

  isInitializing = true;

  initPromise = (async () => {
    console.log('Loading EmbeddingGemma model...');
    try {
      tokenizer = await AutoTokenizer.from_pretrained(MODEL_ID);
      // Use fp32 for browser compatibility (ONNX quantization not always available)
      model = await AutoModel.from_pretrained(MODEL_ID, {
        dtype: 'fp32',
        progress_callback: (progress) => {
          if (progress.status === 'progress') {
            const percent = Math.round((progress.loaded / progress.total) * 100);
            console.log(`Loading model: ${percent}%`);
          }
        },
      });
      console.log('EmbeddingGemma model loaded successfully');
    } catch (error) {
      console.error('Failed to load embedding model:', error);
      throw error;
    } finally {
      isInitializing = false;
    }
  })();

  return initPromise;
}

/**
 * Generate embedding for text
 * @param text - The text to embed
 * @param type - 'query' for search queries, 'document' for bookmark content
 * @returns 768-dimensional vector
 */
export async function generateEmbedding(
  text: string,
  type: 'query' | 'document' = 'document'
): Promise<number[]> {
  // Initialize model if not loaded
  await initEmbeddingModel();

  if (!tokenizer || !model) {
    throw new Error('Embedding model not initialized');
  }

  // Add task-specific prefix
  const prefix = type === 'query' ? PREFIXES.query : PREFIXES.document;
  const input = prefix + text;

  // Tokenize
  const inputs = await tokenizer([input], {
    padding: true,
    truncation: true,
    max_length: 2048, // EmbeddingGemma context window
  });

  // Generate embedding
  const { sentence_embedding } = await model(inputs);

  // Convert to array and normalize
  const vector = sentence_embedding.tolist()[0];
  return normalizeVector(vector);
}

/**
 * Generate embeddings for multiple texts (batch processing)
 */
export async function generateEmbeddings(
  texts: string[],
  type: 'query' | 'document' = 'document'
): Promise<number[][]> {
  await initEmbeddingModel();

  if (!tokenizer || !model) {
    throw new Error('Embedding model not initialized');
  }

  const prefix = type === 'query' ? PREFIXES.query : PREFIXES.document;
  const inputs = texts.map((text) => prefix + text);

  // Tokenize all texts
  const tokenized = await tokenizer(inputs, {
    padding: true,
    truncation: true,
    max_length: 2048,
  });

  // Generate embeddings
  const { sentence_embedding } = await model(tokenized);
  const vectors = sentence_embedding.tolist();

  // Normalize all vectors
  return vectors.map((v: number[]) => normalizeVector(v));
}

/**
 * L2 normalize a vector (unit length)
 */
function normalizeVector(vector: number[]): number[] {
  const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  if (magnitude === 0) return vector;
  return vector.map((val) => val / magnitude);
}

/**
 * Check if model is loaded
 */
export function isModelLoaded(): boolean {
  return tokenizer !== null && model !== null;
}

/**
 * Get model loading progress
 */
export function getModelStatus(): {
  loaded: boolean;
  initializing: boolean;
} {
  return {
    loaded: tokenizer !== null && model !== null,
    initializing: isInitializing,
  };
}
