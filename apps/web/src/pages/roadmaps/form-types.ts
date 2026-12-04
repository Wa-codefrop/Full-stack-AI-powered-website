import type { CurriculumCourse, RoadmapCreate, RoadmapSettings } from '@competencyprep/contracts';

export type PlanFieldsProps = {
  input: RoadmapCreate;
  field: <K extends keyof RoadmapCreate>(name: K, value: RoadmapCreate[K]) => void;
};
export type AvailabilityFieldsProps = PlanFieldsProps & {
  setting: <K extends keyof RoadmapSettings>(name: K, value: RoadmapSettings[K]) => void;
};
export type SourceFieldsProps = PlanFieldsProps & {
  courses: CurriculumCourse[];
  external: string[];
  toggle: (
    name:
      | 'priorityCourseIds'
      | 'weakCourseIds'
      | 'strongCourseIds'
      | 'knownPrerequisiteCourseIds'
      | 'excludedTopicIds'
      | 'reviewedExternalPrerequisites',
    id: string,
    checked: boolean,
  ) => void;
};
