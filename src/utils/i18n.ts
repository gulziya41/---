import { UI_COPY } from '../data/meditationData';
import {
  BuiltInLanguage,
  CustomLanguagePack,
  Language,
  UICopyShape,
} from '../types/meditation';

export function isBuiltInLanguage(lang: Language): lang is BuiltInLanguage {
  return lang === 'ky' || lang === 'ru' || lang === 'en' || lang === 'zh';
}

export function getCopy(
  language: Language,
  customPacks: CustomLanguagePack[]
): UICopyShape {
  if (isBuiltInLanguage(language)) {
    return UI_COPY[language];
  }
  const found = customPacks.find((p) => p.id === language);
  return found ? { ...UI_COPY.ky, ...found.ui } : UI_COPY.ky;
}

export function getCustomPack(
  language: Language,
  customPacks: CustomLanguagePack[]
): CustomLanguagePack | undefined {
  if (isBuiltInLanguage(language)) return undefined;
  return customPacks.find((p) => p.id === language);
}

export function resolveField(
  record: Record<BuiltInLanguage, string>,
  language: Language,
  customValue?: string
): string {
  if (isBuiltInLanguage(language)) {
    return record[language];
  }
  return customValue || record.ky;
}
