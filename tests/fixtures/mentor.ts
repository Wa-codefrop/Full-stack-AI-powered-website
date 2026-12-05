import type {
  MentorReply,
  MentorSession,
  MentorCreate,
} from '../../packages/contracts/src/index.js';
export const lessonInput = (mapId: string): MentorCreate => ({
  mapId,
  topicId: 'topic-1',
  mode: 'flexible',
  language: 'English',
  objective: 'Understand the foundations',
  roadmapId: null,
  consent: { external: true, preferences: false, memory: false, notes: false, conversation: false },
});
export function lessonReply(stage = 1): MentorReply {
  return {
    title: `Synthetic stage ${stage}`,
    markdown:
      '## An everyday idea\nA queue is like waiting at a shop.\n\n```text\n<script>window.mentorUnsafe=true</script>\n```\n\n| Concept | Example |\n| --- | --- |\n| Order | First in, first out |\n\nMath: $x^2$\n\n![external](https://example.test/track)\n<a href="javascript:alert(1)">untrusted</a>',
    summary:
      stage === 5
        ? 'PRIVATE_ANSWER_SUMMARY'
        : 'Generated conversational summary, not assessment evidence.',
    uncertainty: 'Examples are generated; verify technical detail against your course.',
    citations: ['curriculum:topic-1'],
    diagram: {
      nodes: [
        { id: 'a', label: 'Arrive' },
        { id: 'b', label: 'Wait' },
      ],
      edges: [{ from: 'a', to: 'b', label: 'Join the queue' }],
    },
    questions:
      stage === 5
        ? Array.from({ length: 3 }, (_, i) => ({
            question: `Scenario ${i + 1}: Which item leaves the queue first?`,
            options: ['First arrival', 'Last arrival', 'Random item', 'Largest item'],
            answerIndex: 0,
            explanation: `PRIVATE_KEY_${i}: FIFO serves the first arrival.`,
          }))
        : null,
    practical: stage === 5 ? 'Describe a queue example and its boundary case.' : null,
  };
}
export function lessonSession(mapId = '00000000-0000-4000-8000-000000000001'): MentorSession {
  return {
    ...lessonInput(mapId),
    id: '00000000-0000-4000-8000-000000000002',
    title: 'Topic',
    revision: 0,
    consentEpoch: 0,
    createdAt: '2026-12-05T00:00:00.000Z',
    stage: 0,
    turns: [],
    summary: '',
    checkpoint: null,
    practiceHistory: [],
    contextKey: null,
    contextNotice: null,
    deleted: false,
  };
}
