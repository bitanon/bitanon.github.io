import type { APIRoute } from 'astro';
import { llmsFull } from '../lib/llms';

// Every guide in one Markdown file, for AI tools.
export const GET: APIRoute = async ({ site }) => new Response(await llmsFull(site), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
