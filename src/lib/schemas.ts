import { z } from 'zod';

export const LastSeenFallbackModeSchema = z.enum(['when-empty', 'pad-to-3', 'off']);
export type LastSeenFallbackMode = z.infer<typeof LastSeenFallbackModeSchema>;

export const KeywordRankBucketsSchema = z.object({
  top3: z.number().finite().nonnegative(),
  pos4_10: z.number().finite().nonnegative(),
  pos11_20: z.number().finite().nonnegative(),
  pos21_40: z.number().finite().nonnegative(),
});

export const TopKeywordItemSchema = z.object({
  keyword: z.string(),
  ranking: z.number().finite(),
  volume: z.number().finite().nullable(),
  positionGain: z.number().finite().nullable().optional(),
});

export const Slide2KeywordSummarySchema = z.object({
  propertyName: z.string().trim().min(1),
  totalTrackedKeywords: z.number().finite().nonnegative(),
  improvedKeywordsCount: z.number().finite().nonnegative(),
  top10KeywordsCount: z.number().finite().nonnegative(),
  rankBuckets: KeywordRankBucketsSchema,
  topKeywords: z.array(
    z.object({
      keyword: z.string(),
      ranking: z.number().finite(),
      volume: z.number().finite().nullable(),
      positionGain: z.number().finite().nullable(),
    })
  ),
});

export const Slide3BacklinkSummarySchema = z.object({
  propertyName: z.string(),
  projectStartBacklinks: z.number().finite().nullable(),
  projectEndBacklinks: z.number().finite().nullable(),
  backlinksGain: z.number().finite().nullable(),
  projectStartRefDomains: z.number().finite().nullable(),
  projectEndRefDomains: z.number().finite().nonnegative(),
  refDomainsGain: z.number().finite().nullable(),
  highAuthorityCount20to100: z.number().finite().nonnegative(),
  topNewReferringDomains: z.array(z.string()),
  topLostReferringDomains2025: z.array(z.string()),
  progressAnalysisText: z.string(),
  excludedLowAscoreCount: z.number().finite().nonnegative(),
  excludedBadOrDeadCount: z.number().finite().nonnegative(),
});

export const ShareOfVoiceEntrySchema = z.object({
  hotelName: z.string(),
  mentions: z.number().finite().nonnegative(),
  sovPct: z.number().finite(),
  isClient: z.boolean(),
});

export const CitedDomainSchema = z.object({
  domain: z.string(),
  citations: z.number().finite().nonnegative(),
});

export const TopicScoreSchema = z.object({
  topic: z.string(),
  visibilityPct: z.number().finite(),
});

export const PlatformBreakdownSchema = z.object({
  platform: z.string(),
  visibilityPct: z.number().finite(),
  mentions: z.number().finite().nonnegative(),
});

export const SlideImageSchema = z.object({
  dataUrl: z.string().min(1),
  width: z.number().finite().positive().optional(),
  height: z.number().finite().positive().optional(),
});

export const AiVisibilitySummarySchema = z.object({
  propertyName: z.string().trim().min(1, 'Property name is required.'),
  visibilityScorePct: z.number().finite(),
  brandSentimentScore: z.number().finite().nullable(),
  brandMentions: z.number().finite().nonnegative(),
  pagesCited: z.number().finite().nonnegative(),
  shareOfVoice: z.array(ShareOfVoiceEntrySchema),
  top10CitedDomains: z.array(CitedDomainSchema),
  topicScores: z.array(TopicScoreSchema),
  platformBreakdown: z.array(PlatformBreakdownSchema),
});

export const FinalSeoGeoPayloadSchema = z.object({
  propertyName: z.string().trim().min(1, 'Please select a property before generating the Final SEO/GEO Report.'),
  topKeywords: z.array(TopKeywordItemSchema),
  rankBuckets: KeywordRankBucketsSchema.optional(),
  backlinks: Slide3BacklinkSummarySchema,
  aiVisibility: z.object({
    visibilityScorePct: z.number().finite(),
    brandSentimentScore: z.number().finite().nullable(),
    brandMentions: z.number().finite().nonnegative(),
    pagesCited: z.number().finite().nonnegative(),
    slide4Image: SlideImageSchema.nullable().optional(),
    slide5Image: SlideImageSchema.nullable().optional(),
    slide6Image: SlideImageSchema.nullable().optional(),
    shareOfVoice: z.array(
      z.object({
        hotelName: z.string(),
        sovPct: z.number().finite(),
        isClient: z.boolean(),
      })
    ),
    top10CitedDomains: z.array(CitedDomainSchema),
    topicScores: z.array(TopicScoreSchema),
  }),
});

export const AiVisibilityExtractedTextRequestSchema = z.object({
  propertyName: z.string().trim().min(1, 'Property name is required.'),
  extractedText: z.string(),
  filename: z.string().optional(),
});

export const AiVisibilitySummaryRebuildRequestSchema = z.object({
  summary: AiVisibilitySummarySchema,
});

export const AiVisibilityJsonRequestSchema = z.union([
  AiVisibilityExtractedTextRequestSchema,
  AiVisibilitySummaryRebuildRequestSchema,
]);

export function formatZodError(error: z.ZodError): string {
  const first = error.issues[0];
  if (!first) return 'Invalid request payload.';
  const path = first.path.length > 0 ? `${first.path.join('.')}: ` : '';
  return `${path}${first.message}`;
}
