import { defineCollection, defineContentConfig } from '@nuxt/content'
import { z } from 'zod'

const dateField = z.preprocess((value) => {
	if (value instanceof Date) return value.toISOString().slice(0, 10)
	if (typeof value === 'string') return value.slice(0, 10)
	return value
}, z.string())

const tags = z.array(z.string()).default([])
const platforms = z.array(z.string()).default([])
const draft = z.boolean().default(false)

export default defineContentConfig({
	collections: {
		reviews: defineCollection({
			type: 'page',
			source: 'reviews/*.md',
			schema: z.object({
				title: z.string(),
				description: z.string(),
				pubDate: dateField,
				updatedDate: dateField.optional(),
				software: z.string(),
				site: z.string().url().optional(),
				platforms,
				price: z.string(),
				score: z.number().min(0).max(10).optional(),
				verdict: z.enum(['推荐', '可以试试', '不推荐']).optional(),
				category: z.string().default(''),
				tags,
				draft,
			}),
		}),
		articles: defineCollection({
			type: 'page',
			source: 'articles/*.md',
			schema: z.object({
				title: z.string(),
				description: z.string(),
				pubDate: dateField,
				updatedDate: dateField.optional(),
				tags,
				draft,
			}),
		}),
		notes: defineCollection({
			type: 'page',
			source: 'notes/*.md',
			schema: z.object({
				title: z.string(),
				description: z.string(),
				pubDate: dateField,
				updatedDate: dateField.optional(),
				tags,
				draft,
			}),
		}),
		recommendations: defineCollection({
			type: 'page',
			source: 'recommendations/*.md',
			schema: z.object({
				title: z.string(),
				description: z.string(),
				category: z.string(),
				url: z.string().url(),
				price: z.string(),
				platforms,
				updatedDate: dateField,
				tags,
				draft,
			}),
		}),
	},
})
