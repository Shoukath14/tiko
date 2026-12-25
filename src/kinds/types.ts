import type { ReactNode } from 'react';
import type { EntryData, EntryRecord, TrackerKind, TrackerRecord } from '../core/schema';

export interface KindFormProps {
  tracker: TrackerRecord;
  value: EntryData;
  onChange: (next: EntryData) => void;
}

export interface KindRowProps {
  tracker: TrackerRecord;
  entry: EntryRecord;
}

export interface KindModule {
  kind: TrackerKind;
  label: string;
  defaultData: (tracker: TrackerRecord) => EntryData;
  validateData?: (data: EntryData) => string | null;
  Form: (props: KindFormProps) => ReactNode;
  Row: (props: KindRowProps) => ReactNode;
  getSearchText: (entry: EntryRecord) => string;
}
