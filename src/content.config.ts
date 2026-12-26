import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const md = (dir: string) => glob({ pattern: '**/*.md', base: `./src/content/${dir}` });

const projects = defineCollection({
  loader: md('projects'),
  schema: z.object({
    title: z.string().max(13), // the display has 13 characters
    freq: z.number().min(87).max(108),
    drawing: z.enum(['tonebox', 'amp', 'clipper', 'life']).optional(),
    image: z.string().optional(), // a photo in public/, used instead of the drawing
    colours: z.array(z.string().regex(/^#[0-9a-f]{6}$/i)).length(3), // dark, mid, light
    song: z.string().optional(),
    songTitle: z.string().optional(),
    loop: z.array(z.number()).optional(), // placeholder notes until there is a song
    stream: z.url().optional(),
    status: z.url().optional(), // Icecast status-json.xsl, for the live song title
  }).refine((p) => p.drawing || p.image, 'Give it a drawing or an image')
    .refine((p) => p.stream || p.song || p.loop, 'Give it a song, a stream or a placeholder loop'),
});

const pedals = defineCollection({
  loader: md('pedals'),
  schema: z.object({ title: z.string().max(12), order: z.number() }),
});

const notes = defineCollection({
  loader: md('notes'),
  schema: z.object({ title: z.string(), date: z.date(), drawing: z.enum(['strat']).optional() }),
});

export const collections = { projects, pedals, notes };
