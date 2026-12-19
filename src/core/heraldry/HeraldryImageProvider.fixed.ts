/*
 * HeraldryImageProvider - Interfaz para proveedores de generación de imágenes heráldicas
 *
 * Define el contrato para proveedores de IA que generan escudos heráldicos.
 * El frontend depende de esta interfaz, no de implementaciones específicas.
 * El backend es responsable de invocar el proveedor real y manejar API keys.
 */

export type HeraldryGenerationStatus = 'idle' | 'analyzing' | 'generating' | 'processing' | 'completed' | 'failed';

export interface HeraldryGenerationResult {
  success: boolean;
  imageUrl?: string;
  imagePrompt?: string;
  imageProvider?: string;
  error?: string;
  generationTime?: number;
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
} // <-- Corregido: Llave de cierre faltante

/**
 * Fabrica de proveedores de IA.
 */
export function createHeraldryImageProvider(_config: ProviderConfiguration): HeraldryImageProvider {
  const provider = _config.provider;

  switch (provider) {
    case 'openai':
      return new OpenAIHeraldryProvider(_config);
    case 'anthropic':
      return new AnthropicHeraldryProvider(_config);
    case 'google-vertex':
      return new GoogleVertexHeraldryProvider(_config);
    case 'azure-openai':
      return new AzureOpenAIHeraldryProvider(_config);
    case 'custom':
      return new CustomHeraldryProvider(_config);
    case 'free':
      return new FreeHeraldryProvider(_config);
    default:
      throw new Error(`Unsupported IA provider: ${provider}`);
  }
} // <-- Corregido: Llave de cierre faltante

/**
 * Clase base para proveedores de IA.
 */
abstract class BaseHeraldryImageProvider implements HeraldryImageProvider {
  protected _config: ProviderConfiguration;

  constructor(_config: ProviderConfiguration) {
    this._config = _config;
  }

  abstract generateCoatOfArms(config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult>;
  abstract regenerateCoatOfArms(previousResult: HeraldryGenerationResult, config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult>;
  abstract getGenerationStatus(generationId: string): Promise<{ status: HeraldryGenerationStatus; progress?: number; error?: string; }>;
  protected abstract handleError(error: any): string;
}

/**
 * Proveedor de IA usando Google Vertex AI (Recomendado para tu perfil de Google Cloud)
 */
class GoogleVertexHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return {
      success: false,
      error: 'Google Vertex provider requires backend implementation.'
    };
  }

  async regenerateCoatOfArms(previousResult: HeraldryGenerationResult, config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return { success: false, error: 'Google Vertex provider requires backend implementation.' };
  }

  async getGenerationStatus(generationId: string) {
    return { status: 'idle' as HeraldryGenerationStatus };
  }

  protected handleError(error: any): string {
    return 'Error al generar el escudo en Google Vertex AI.';
  }
}

/**
 * Proveedor de IA usando OpenAI.
 */
class OpenAIHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return { success: false, error: 'OpenAI provider requires backend implementation.' };
  }
  async regenerateCoatOfArms(prev: HeraldryGenerationResult, config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return { success: false, error: 'OpenAI provider requires backend implementation.' };
  }
  async getGenerationStatus(id: string) { return { status: 'idle' as HeraldryGenerationStatus }; }
  protected handleError(error: any): string { return 'Error en OpenAI.'; }
}

class AnthropicHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(_config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return { success: false, error: 'Anthropic provider requires backend implementation.' };
  }
  async regenerateCoatOfArms(_prev: HeraldryGenerationResult, _config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return { success: false, error: 'Anthropic provider requires backend implementation.' };
  }
  async getGenerationStatus(_id: string) { return { status: 'idle' as HeraldryGenerationStatus }; }
  protected handleError(_error: any): string { return 'Error en Anthropic.'; }
}

class AzureOpenAIHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(_config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return { success: false, error: 'Azure OpenAI provider requires backend implementation.' };
  }
  async regenerateCoatOfArms(_prev: HeraldryGenerationResult, _config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return { success: false, error: 'Azure OpenAI provider requires backend implementation.' };
  }
  async getGenerationStatus(_id: string) { return { status: 'idle' as HeraldryGenerationStatus }; }
  protected handleError(_error: any): string { return 'Error en Azure OpenAI.'; }
}


class CustomHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return { success: false, error: 'Custom provider requires backend implementation.' };
  }
  async regenerateCoatOfArms(prev: HeraldryGenerationResult, config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return { success: false, error: 'Custom provider requires backend implementation.' };
  }
  async getGenerationStatus(id: string) { return { status: 'idle' as HeraldryGenerationStatus }; }
  protected handleError(error: any): string { return 'Error en proveedor personalizado.'; }
} // <-- Corregido: Llave de cierre faltante

/**
 * Proveedor gratuito y ligero
 */
class FreeHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(_config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    const surnames = _config.surnames || ['Desconocido'];
    const familyName = _config.familyName || 'Familia';
    
    const prompt = `Crear escudo heráldico original para el nombre ${familyName} con apellidos ${surnames.join(', ')}. 
      Estilo medieval español, colores oro y borgoña.`;

    return {
      success: true,
      imagePrompt: prompt,
      imageProvider: 'free-heraldry-provider',
      generationTime: Date.now()
    };
  }

  async regenerateCoatOfArms(_prev: HeraldryGenerationResult, _config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return this.generateCoatOfArms(_config);
  }

  async getGenerationStatus(_id: string) {
    return { status: 'completed' as HeraldryGenerationStatus, progress: 100 };
  }

  protected handleError(_error: any): string {
    return 'Error en el proveedor gratuito.';
  }
}