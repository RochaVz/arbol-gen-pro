/**
 * HeraldryImageProvider - Interfaz para proveedores de generación de imágenes heráldicas
 */

export type HeraldryGenerationStatus = 'idle' | 'analyzing' | 'generating' | 'processing' | 'completed' | 'failed';

export interface HeraldryGenerationResult {
  success: boolean;
  imageUrl?: string;
  imagePrompt?: string;
  imageProvider?: string;
  error?: string;
  generationTime?: number;
  generationId?: string; // Añadido para seguimiento de estado
}

export interface HeraldryGenerationConfig {
  familyName: string;
  surnames: string[];
  selectedColors: string[];
  selectedStyle: 'spanish-medieval' | 'european-classic' | 'portuguese-royal' | 'custom';
  selectedSymbols: string[];
  motto?: string;
  historicalContext?: boolean;
}

export interface HeraldryImageProvider {
  generateCoatOfArms(config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult>;
  regenerateCoatOfArms(previousResult: HeraldryGenerationResult, config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult>;
  getGenerationStatus(generationId: string): Promise<{
    status: HeraldryGenerationStatus;
    progress?: number;
    error?: string;
  }>;
}

/**
 * Opciones de proveedor de IA
 */
export type IAProviderType = 'openai' | 'anthropic' | 'google-vertex' | 'azure-openai' | 'custom' | 'free';

export interface ProviderConfiguration {
  provider: IAProviderType;
  apiKey?: string;
  model?: string;
  endpoint?: string;
  timeout?: number;
  maxRetries?: number;
  projectId?: string; // Útil para Google Vertex AI
}

/**
 * Clase base para proveedores de IA.
 */
abstract class BaseHeraldryImageProvider implements HeraldryImageProvider {
  protected _config: ProviderConfiguration;

  constructor(config: ProviderConfiguration) {
    this._config = config;
  }

  abstract generateCoatOfArms(config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult>;
  
  abstract regenerateCoatOfArms(previousResult: HeraldryGenerationResult, config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult>;

  abstract getGenerationStatus(generationId: string): Promise<{
    status: HeraldryGenerationStatus;
    progress?: number;
    error?: string;
  }>;

  protected abstract handleError(error: any): string;
}

/**
 * Implementaciones específicas de proveedores
 */

class OpenAIHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(_config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return { success: false, error: 'OpenAI requiere implementación en backend.' };
  }
  async regenerateCoatOfArms(_prev: HeraldryGenerationResult, _config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return { success: false, error: 'OpenAI requiere implementación en backend.' };
  }
  async getGenerationStatus(_id: string) { return { status: 'idle' as HeraldryGenerationStatus }; }
  protected handleError(_error: unknown) { return 'Error en OpenAI'; }
}

class GoogleVertexHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(_config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    // Aquí se integraría con Vertex AI (Imagen 3, por ejemplo)
    return { success: false, error: 'Google Vertex requiere implementación en backend.' };
  }
  async regenerateCoatOfArms(_prev: HeraldryGenerationResult, _config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return { success: false, error: 'Google Vertex requiere implementación en backend.' };
  }
  async getGenerationStatus(_id: string) { return { status: 'idle' as HeraldryGenerationStatus }; }
  protected handleError(_error: unknown) { return 'Error en Google Vertex AI'; }
}

// ... (Otras clases como Anthropic, Azure, etc., seguirían el mismo patrón)

class FreeHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    const surnames = config.surnames || ['Desconocido'];
    const familyName = config.familyName || 'Familia';
    
    const prompt = `Escudo heráldico para ${familyName} (${surnames.join(', ')}). Estilo: ${config.selectedStyle}.`;

    return {
      success: true,
      imagePrompt: prompt,
      imageProvider: 'free-provider',
      generationTime: Date.now()
    };
  }

  async regenerateCoatOfArms(_prev: HeraldryGenerationResult, config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return this.generateCoatOfArms(config);
  }

  async getGenerationStatus(_id: string) {
    return { status: 'completed' as HeraldryGenerationStatus, progress: 100 };
  }

  protected handleError(_error: unknown) { return 'Error en proveedor gratuito'; }
}

/**
 * Fábrica de proveedores de IA corregida.
 */
export function createHeraldryImageProvider(config: ProviderConfiguration): HeraldryImageProvider {
  switch (config.provider) {
    case 'openai':
      return new OpenAIHeraldryProvider(config);
    case 'google-vertex':
      return new GoogleVertexHeraldryProvider(config);
    case 'free':
      return new FreeHeraldryProvider(config);
    default:
      throw new Error(`Unsupported IA provider: ${config.provider}`);
  }
}