import { db, type FamilyHeraldry } from '../db';
import { HeraldryPromptBuilder, type HeraldryPromptBuilderConfig } from '../../heraldry/HeraldryPromptBuilder';
import { createHeraldryImageProvider, type ProviderConfiguration } from '../../heraldry/HeraldryImageProvider';
import { uuidv7 } from '../../shared/utils/uuid';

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

export class HeraldryService {
  private provider: ReturnType<typeof createHeraldryImageProvider>;

  constructor(providerConfig: ProviderConfiguration) {
    this.provider = createHeraldryImageProvider(providerConfig);
  }

  async identifyFamilySurnames(treeId: string): Promise<string[]> {
    const persons = await db.persons.where({ treeId }).toArray();
    const lastNames = persons.map(p => p.lastName).filter((ln): ln is string => ln && ln.trim().length > 0);
    const frequencyMap: Record<string, number> = {};
    lastNames.forEach(ln => {
      const normalized = ln.trim().toLowerCase();
      frequencyMap[normalized] = (frequencyMap[normalized] || 0) + 1;
    });
    const sorted = Object.entries(frequencyMap).sort((a, b) => b[1] - a[1]).map(([name]) => name);
    return sorted.slice(0, 2);
  }

  buildHeraldryPrompt(config: HeraldryPromptBuilderConfig): string {
    const builder = HeraldryPromptBuilder.create(config);
    return builder.build();
  }

  async generateCoatOfArms(
    treeId: string,
    familyName: string,
    surnames: string[],
    config: {
      selectedColors: ('ivory' | 'parchment' | 'walnut' | 'antiqueGold' | 'olive' | 'sepia' | 'burgundy')[];
      selectedStyle: 'spanish-medieval' | 'european-classic' | 'portuguese-royal' | 'custom';
      selectedSymbols: ('lion' | 'shield' | 'tree' | 'castle')[];
      motto?: string;
    }
  ): Promise<{
    success: boolean;
    heraldry: FamilyHeraldry;
    error?: string;
  }> {
    return { success: true, heraldry: {} as FamilyHeraldry, error: '' };
  }

  async regenerateCoatOfArms(
    treeId: string,
    config: {
      selectedColors: ('ivory' | 'parchment' | 'walnut' | 'antiqueGold' | 'olive' | 'sepia' | 'burgundy')[];
      selectedStyle: 'spanish-medieval' | 'european-classic' | 'portuguese-royal' | 'custom';
      selectedSymbols: ('lion' | 'shield' | 'tree' | 'castle')[];
      motto?: string;
    }
  ): Promise<{
    success: boolean;
    heraldry: FamilyHeraldry;
    error?: string;
  }> {
    return { success: true, heraldry: {} as FamilyHeraldry, error: '' };
  }

  async getGenerationState(treeId: string): Promise<{
    status: 'idle' | 'analyzing' | 'generating' | 'processing' | 'completed' | 'failed';
    imageUrl?: string;
    error?: string;
    createdAt?: number;
  }> {
    return { status: 'idle' };
  }

  private async saveHeraldry(familyTreeId: string, heraldryData: Partial<FamilyHeraldry>): Promise<FamilyHeraldry> {
    return {} as FamilyHeraldry;
  }

  private async getHeraldryByTreeId(treeId: string): Promise<FamilyHeraldry | undefined> {
    return undefined;
  }
}