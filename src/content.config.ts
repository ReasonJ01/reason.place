import { defineCollection, z } from 'astro:content';

const writing = defineCollection({
  schema: ({ image }) => z.object({
    title: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    description: z.string(),
    tags: z.array(z.string()).optional(),
    draft: z.boolean()
  })
});

export const collections = { writing };
