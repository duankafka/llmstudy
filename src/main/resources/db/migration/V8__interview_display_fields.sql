-- V8: interview display fields for frontend (short labels, phrases, company order/category)

ALTER TABLE interview_topics
    ADD COLUMN short_label varchar(200),
    ADD COLUMN company_phrase varchar(200);

UPDATE interview_topics SET short_label = 'embeddings', company_phrase = 'embeddings' WHERE slug = 'embeddings';
UPDATE interview_topics SET short_label = 'attention', company_phrase = 'attention and the transformer block' WHERE slug = 'attention';
UPDATE interview_topics SET short_label = 'where the time goes', company_phrase = 'where the time goes: bandwidth, batching and memory' WHERE slug = 'where-the-time-goes';
UPDATE interview_topics SET short_label = 'training', company_phrase = 'training and optimisation' WHERE slug = 'training';
UPDATE interview_topics SET short_label = 'ML system design', company_phrase = 'ML system design' WHERE slug = 'ml-system-design';
UPDATE interview_topics SET short_label = 'RAG', company_phrase = 'retrieval-augmented generation' WHERE slug = 'rag';
UPDATE interview_topics SET short_label = 'MoE & parallelism', company_phrase = 'mixture of experts and parallelism' WHERE slug = 'moe-and-parallelism';
UPDATE interview_topics SET short_label = 'tokenization', company_phrase = 'tokenization' WHERE slug = 'tokenization';
UPDATE interview_topics SET short_label = 'context & KV cache', company_phrase = 'context windows and the KV cache' WHERE slug = 'context-and-kv-cache';
UPDATE interview_topics SET short_label = 'latency & throughput', company_phrase = 'latency, throughput and goodput' WHERE slug = 'latency-and-throughput';
UPDATE interview_topics SET short_label = 'context selection', company_phrase = 'selecting, ordering and compressing context' WHERE slug = 'context';
UPDATE interview_topics SET short_label = 'cost per request', company_phrase = 'cost per request' WHERE slug = 'cost';
UPDATE interview_topics SET short_label = 'structured outputs', company_phrase = 'examples and structured outputs' WHERE slug = 'structured-outputs';
UPDATE interview_topics SET short_label = 'fine-tuning & alignment', company_phrase = 'fine-tuning and alignment' WHERE slug = 'fine-tuning';
UPDATE interview_topics SET short_label = 'hallucination', company_phrase = 'hallucination and limits' WHERE slug = 'hallucination';
UPDATE interview_topics SET short_label = 'benchmarking', company_phrase = 'benchmarking and the capstone' WHERE slug = 'benchmarking';
UPDATE interview_topics SET short_label = 'multimodal', company_phrase = 'multimodal models' WHERE slug = 'multimodal';
UPDATE interview_topics SET short_label = 'success criteria', company_phrase = 'success criteria and rubrics' WHERE slug = 'success-criteria';
UPDATE interview_topics SET short_label = 'sampling', company_phrase = 'next-token prediction and sampling' WHERE slug = 'sampling';
UPDATE interview_topics SET short_label = 'prompt injection', company_phrase = 'prompt injection and defences' WHERE slug = 'prompt-injection';
UPDATE interview_topics SET short_label = 'agents', company_phrase = 'agents' WHERE slug = 'agents';
UPDATE interview_topics SET short_label = 'AI judges', company_phrase = 'models as judges' WHERE slug = 'ai-judges';
UPDATE interview_topics SET short_label = 'tools & constraints', company_phrase = 'tool calls and constrained sampling' WHERE slug = 'tools-and-constraints';
UPDATE interview_topics SET short_label = 'regression tests', company_phrase = 'prompt versions and regression tests' WHERE slug = 'regression-testing';
UPDATE interview_topics SET short_label = 'reference scoring', company_phrase = 'scoring against references' WHERE slug = 'reference-scoring';
UPDATE interview_topics SET short_label = 'quantization', company_phrase = 'precision and quantization' WHERE slug = 'quantization';
UPDATE interview_topics SET short_label = 'error analysis', company_phrase = 'error analysis' WHERE slug = 'error-analysis';
UPDATE interview_topics SET short_label = 'comparing systems', company_phrase = 'comparing systems' WHERE slug = 'comparing-systems';

UPDATE interview_companies SET sort_order = 1 WHERE slug = 'openai';
UPDATE interview_companies SET sort_order = 2 WHERE slug = 'anthropic';
UPDATE interview_companies SET sort_order = 3 WHERE slug = 'mistral-ai';
UPDATE interview_companies SET sort_order = 4 WHERE slug = 'meta';
UPDATE interview_companies SET sort_order = 5 WHERE slug = 'microsoft';
UPDATE interview_companies SET sort_order = 6 WHERE slug = 'google';
UPDATE interview_companies SET sort_order = 7 WHERE slug = 'amazon';
UPDATE interview_companies SET sort_order = 8 WHERE slug = 'apple';
UPDATE interview_companies SET sort_order = 9 WHERE slug = 'nvidia';
UPDATE interview_companies SET sort_order = 10 WHERE slug = 'netflix';
UPDATE interview_companies SET sort_order = 11 WHERE slug = 'bytedance';
UPDATE interview_companies SET sort_order = 12 WHERE slug = 'scale-ai';
UPDATE interview_companies SET sort_order = 13 WHERE slug = 'cohere';
UPDATE interview_companies SET sort_order = 14 WHERE slug = 'databricks';
UPDATE interview_companies SET sort_order = 15 WHERE slug = 'perplexity';
UPDATE interview_companies SET sort_order = 16 WHERE slug = 'adobe';
UPDATE interview_companies SET sort_order = 17 WHERE slug = 'airbnb';
UPDATE interview_companies SET sort_order = 18 WHERE slug = 'applied-intuition';
UPDATE interview_companies SET sort_order = 19 WHERE slug = 'atlassian';
UPDATE interview_companies SET sort_order = 20 WHERE slug = 'aurora';
UPDATE interview_companies SET sort_order = 21 WHERE slug = 'c3-ai';
UPDATE interview_companies SET sort_order = 22 WHERE slug = 'capital-one';
UPDATE interview_companies SET sort_order = 23 WHERE slug = 'citadel';
UPDATE interview_companies SET sort_order = 24 WHERE slug = 'coinbase';
UPDATE interview_companies SET sort_order = 25 WHERE slug = 'datadog';
UPDATE interview_companies SET sort_order = 26 WHERE slug = 'decagon';
UPDATE interview_companies SET sort_order = 27 WHERE slug = 'doordash';
UPDATE interview_companies SET sort_order = 28 WHERE slug = 'ebay';
UPDATE interview_companies SET sort_order = 29 WHERE slug = 'figma';
UPDATE interview_companies SET sort_order = 30 WHERE slug = 'glean';
UPDATE interview_companies SET sort_order = 31 WHERE slug = 'grammarly';
UPDATE interview_companies SET sort_order = 32 WHERE slug = 'harvey';
UPDATE interview_companies SET sort_order = 33 WHERE slug = 'ibm';
UPDATE interview_companies SET sort_order = 34 WHERE slug = 'jane-street';
UPDATE interview_companies SET sort_order = 35 WHERE slug = 'linkedin';
UPDATE interview_companies SET sort_order = 36 WHERE slug = 'luma-ai';
UPDATE interview_companies SET sort_order = 37 WHERE slug = 'lyft';
UPDATE interview_companies SET sort_order = 38 WHERE slug = 'mercor';
UPDATE interview_companies SET sort_order = 39 WHERE slug = 'nuro';
UPDATE interview_companies SET sort_order = 40 WHERE slug = 'oracle';
UPDATE interview_companies SET sort_order = 41 WHERE slug = 'paypal';
UPDATE interview_companies SET sort_order = 42 WHERE slug = 'pinterest';
UPDATE interview_companies SET sort_order = 43 WHERE slug = 'reddit';
UPDATE interview_companies SET sort_order = 44 WHERE slug = 'roblox';
UPDATE interview_companies SET sort_order = 45 WHERE slug = 'shopify';
UPDATE interview_companies SET sort_order = 46 WHERE slug = 'sierra';
UPDATE interview_companies SET sort_order = 47 WHERE slug = 'snap';
UPDATE interview_companies SET sort_order = 48 WHERE slug = 'snowflake';
UPDATE interview_companies SET sort_order = 49 WHERE slug = 'spotify';
UPDATE interview_companies SET sort_order = 50 WHERE slug = 'tesla';
UPDATE interview_companies SET sort_order = 51 WHERE slug = 'tiktok';
UPDATE interview_companies SET sort_order = 52 WHERE slug = 'uber';
UPDATE interview_companies SET sort_order = 53 WHERE slug = 'walmart';
UPDATE interview_companies SET sort_order = 54 WHERE slug = 'waymo';
UPDATE interview_companies SET sort_order = 55 WHERE slug = 'workday';
UPDATE interview_companies SET sort_order = 56 WHERE slug = 'xai';
UPDATE interview_companies SET sort_order = 57 WHERE slug = 'yahoo';
UPDATE interview_companies SET sort_order = 58 WHERE slug = 'zoox';

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI lab"', true) WHERE slug = 'openai' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '9', true) WHERE slug = 'openai' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI lab"', true) WHERE slug = 'anthropic' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '10', true) WHERE slug = 'anthropic' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI lab"', true) WHERE slug = 'mistral-ai' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '16', true) WHERE slug = 'mistral-ai' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'meta' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '9', true) WHERE slug = 'meta' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'microsoft' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '11', true) WHERE slug = 'microsoft' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'google' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '11', true) WHERE slug = 'google' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'amazon' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '13', true) WHERE slug = 'amazon' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'apple' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '6', true) WHERE slug = 'apple' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'nvidia' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '6', true) WHERE slug = 'nvidia' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'netflix' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '7', true) WHERE slug = 'netflix' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'bytedance' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '8', true) WHERE slug = 'bytedance' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'scale-ai' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '7', true) WHERE slug = 'scale-ai' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'cohere' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '7', true) WHERE slug = 'cohere' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'databricks' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '4', true) WHERE slug = 'databricks' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'perplexity' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '3', true) WHERE slug = 'perplexity' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'adobe' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '4', true) WHERE slug = 'adobe' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'airbnb' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '4', true) WHERE slug = 'airbnb' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'applied-intuition' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '3', true) WHERE slug = 'applied-intuition' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'atlassian' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '3', true) WHERE slug = 'atlassian' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'aurora' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '1', true) WHERE slug = 'aurora' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'c3-ai' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '4', true) WHERE slug = 'c3-ai' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'capital-one' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '4', true) WHERE slug = 'capital-one' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'citadel' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '2', true) WHERE slug = 'citadel' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'coinbase' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '1', true) WHERE slug = 'coinbase' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'datadog' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '3', true) WHERE slug = 'datadog' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'decagon' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '3', true) WHERE slug = 'decagon' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'doordash' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '3', true) WHERE slug = 'doordash' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'ebay' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '2', true) WHERE slug = 'ebay' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'figma' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '4', true) WHERE slug = 'figma' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'glean' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '2', true) WHERE slug = 'glean' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'grammarly' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '1', true) WHERE slug = 'grammarly' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'harvey' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '6', true) WHERE slug = 'harvey' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'ibm' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '1', true) WHERE slug = 'ibm' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'jane-street' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '1', true) WHERE slug = 'jane-street' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'linkedin' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '5', true) WHERE slug = 'linkedin' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'luma-ai' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '3', true) WHERE slug = 'luma-ai' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'lyft' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '4', true) WHERE slug = 'lyft' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'mercor' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '5', true) WHERE slug = 'mercor' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'nuro' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '2', true) WHERE slug = 'nuro' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'oracle' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '1', true) WHERE slug = 'oracle' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'paypal' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '4', true) WHERE slug = 'paypal' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'pinterest' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '6', true) WHERE slug = 'pinterest' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'reddit' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '3', true) WHERE slug = 'reddit' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'roblox' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '3', true) WHERE slug = 'roblox' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'shopify' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '2', true) WHERE slug = 'shopify' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'sierra' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '2', true) WHERE slug = 'sierra' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'snap' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '8', true) WHERE slug = 'snap' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'snowflake' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '2', true) WHERE slug = 'snowflake' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'spotify' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '2', true) WHERE slug = 'spotify' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'tesla' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '4', true) WHERE slug = 'tesla' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'tiktok' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '10', true) WHERE slug = 'tiktok' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'uber' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '5', true) WHERE slug = 'uber' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'walmart' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '2', true) WHERE slug = 'walmart' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'waymo' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '6', true) WHERE slug = 'waymo' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'workday' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '1', true) WHERE slug = 'workday' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI lab"', true) WHERE slug = 'xai' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '1', true) WHERE slug = 'xai' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"Big tech"', true) WHERE slug = 'yahoo' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '1', true) WHERE slug = 'yahoo' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);

UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{category}', '"AI startup"', true) WHERE slug = 'zoox' AND (meta_json IS NULL OR meta_json->>'category' IS NULL OR meta_json->>'category' = '');
UPDATE interview_companies SET meta_json = jsonb_set(COALESCE(meta_json, '{}'), '{question_count}', '1', true) WHERE slug = 'zoox' AND (meta_json IS NULL OR meta_json->>'question_count' IS NULL);
