import { db } from '../../db';
import type { FamilyHeraldry } from '../../db/schema';
import { HeraldryPromptBuilder, type HeraldryPromptBuilderConfig } from '../HeraldryPromptBuilder';
import type { ProviderConfiguration } from '../HeraldryImageProvider';
import { uuidv7 } from '../../../shared/utils/uuid';

const NOT_IMPLEMENTED = 'La generación de imágenes heráldicas aún no está habilitada.';

export interface HeraldryInitialState {
  familyName: string;
  surnames: string[];
  selectedColors: ('ivory' | 'parchment' | 'walnut' | 'antiqueGold' | 'olive' | 'sepia' | 'burgundy')[];
  selectedStyle: 'spanish-medieval' | 'european-classic' | 'portuguese-royal' | 'custom';
  selectedSymbols: ('lion' | 'shield' | 'tree' | 'castle')[];
  motto?: string;
  generationStatus: 'idle' | 'analyzing' | 'generating' | 'processing' | 'completed' | 'failed';
  imageUrl?: string;
  error?: string;
}

type HeraldryOptions = Pick<
  HeraldryInitialState,
  'selectedColors' | 'selectedStyle' | 'selectedSymbols' | 'motto'
>;

interface HeraldryOperationResult {
  success: boolean;
  heraldry: FamilyHeraldry;
  error?: string;
}

export class HeraldryService {
  constructor(_providerConfig: ProviderConfiguration) {}

  async identifyFamilySurnames(treeId: string): Promise<string[]> {
    const persons = await db.persons.where({ treeId }).toArray();
    const frequency = new Map<string, number>();

    for (const person of persons) {
      const surname = person.lastName?.trim();
      if (!surname) continue;
      const key = surname.toLocaleLowerCase();
      frequency.set(key, (frequency.get(key) ?? 0) + 1);
    }

    return [...frequency]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([surname]) => surname);
  }

  buildHeraldryPrompt(config: HeraldryPromptBuilderConfig): string {
    return HeraldryPromptBuilder.create(config).build();
  }

  async generateCoatOfArms(
    treeId: string,
    familyName: string,
    surnames: string[],
    _config: HeraldryOptions
  ): Promise<HeraldryOperationResult> {
    const heraldry = await this.saveHeraldry(treeId, {
      familyName,
      surnames,
      generationStatus: 'failed',
    });
    return { success: false, heraldry, error: NOT_IMPLEMENTED };
  }

  async regenerateCoatOfArms(
    treeId: string,
    _config: HeraldryOptions
  ): Promise<HeraldryOperationResult> {
    const existing = await this.getHeraldryByTreeId(treeId);
    const heraldry = existing
      ? await this.saveHeraldry(treeId, { generationStatus: 'failed' })
      : await this.saveHeraldry(treeId, {
          familyName: 'Familia',
          surnames: [],
          generationStatus: 'failed',
        });
    return { success: false, heraldry, error: NOT_IMPLEMENTED };
  }

  async getGenerationState(treeId: string): Promise<{
    status: HeraldryInitialState['generationStatus'];
    imageUrl?: string;
    error?: string;
    createdAt?: number;
  }> {
    const heraldry = await this.getHeraldryByTreeId(treeId);
    return heraldry
      ? {
          status: heraldry.generationStatus,
          imageUrl: heraldry.imageUrl,
          error: heraldry.generationStatus === 'failed' ? NOT_IMPLEMENTED : undefined,
          createdAt: heraldry.createdAt,
        }
      : { status: 'idle' };
  }

  private async saveHeraldry(
    familyTreeId: string,
    heraldryData: Partial<FamilyHeraldry>
  ): Promise<FamilyHeraldry> {
    const existing = await this.getHeraldryByTreeId(familyTreeId);
    const now = Date.now();
    const heraldry: FamilyHeraldry = {
      id: existing?.id ?? uuidv7(),
      familyTreeId,
      familyName: existing?.familyName ?? 'Familia',
      surnames: existing?.surnames ?? [],
      generationStatus: existing?.generationStatus ?? 'idle',
      isCover: existing?.isCover ?? true,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      serverVersion: existing?.serverVersion ?? 0,
      localRevision: existing?.localRevision ?? 0,
      syncStatus: 'pending',
      deletedAt: null,
      deletedBy: null,
      ...heraldryData,
    };

    await db.familyHeraldry.put(heraldry);
    return heraldry;
  }

  private async getHeraldryByTreeId(treeId: string): Promise<FamilyHeraldry | undefined> {
    return db.familyHeraldry.where('familyTreeId').equals(treeId).first();
  }
}
