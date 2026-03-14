import { z } from 'zod';

export const bookmarkSchema = z.object({
  id: z.string().uuid(),
  url: z.string().url(),
  title: z.string().min(1),
  description: z.string().optional(),
  content: z.string().optional(),
  collection_id: z.string().uuid().optional(),
  tags: z.array(z.string()).optional(),
  favicon_url: z.string().url().optional(),
  created_at: z.number().optional(),
  updated_at: z.number().optional(),
});

export const collectionSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  description: z.string().optional(),
  parent_id: z.string().uuid().optional(),
  created_at: z.number().optional(),
});

export const searchSchema = z.object({
  query: z.string().min(1),
  limit: z.number().default(10),
  type: z.enum(['semantic', 'text']).default('semantic'),
});

export type Bookmark = z.infer<typeof bookmarkSchema>;
export type Collection = z.infer<typeof collectionSchema>;
export type SearchParams = z.infer<typeof searchSchema>;
