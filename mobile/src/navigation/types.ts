import type { PillarType } from '../types';

export type MainTabParamList = {
  Beranda: undefined;
  Eksplorasi: { initialPillar?: PillarType } | undefined;
  Tersimpan: undefined;
  Pengaturan: undefined;
};

export type RootStackParamList = {
  Onboarding: undefined;
  Auth: { mode?: 'login' | 'register' } | undefined;
  MainTabs: undefined;
  SubjectDetail: { subjectId?: string; pillar?: PillarType; title?: string };
  LearnDetail: { topicId: string };
  Quiz: { topicId: string };
  EditProfile: undefined;
};
