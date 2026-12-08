/*
 * HeraldryImageProvider - Interfaz para proveedores de generaci├│n de im├ígenes her├íldicas
 *
 * Define el contrato para proveedores de IA que generan escudos her├íldicos.
 * El frontend depende de esta interfaz, no de implementaciones espec├¡ficas.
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
export type IAProviderType = 'openai' | 'anthropic' | 'google-vertex' | 'azure-openai' | 'custom';
export interface ProviderConfiguration {
  provider: IAProviderType;
  apiKey?: string;
  model?: string;
  endpoint?: string;
  timeout?: number;
  maxRetries?: number;
}
/**
 * Fabrica de proveedores de IA.
 * Permite crear instancias de proveedores sin acoplar el frontend a una implementaci├│n espec├¡fica.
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
    default:
      throw new Error(`Unsupported IA provider: ${provider}`);
  }
/**
 * Clase base para proveedores de IA.
 * Implementa la l├│gica com├║n y la abstracci├│n del patr├│n de proveedor.
 */
abstract class BaseHeraldryImageProvider implements HeraldryImageProvider {
  protected _config: ProviderConfiguration;

  constructor(_config: ProviderConfiguration) {
    this._config = _config;
  }

  /**
   * Genera un nuevo escudo her├íldico familiar.
   */
  async generateCoatOfArms(config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    throw new Error('This method should be overridden in a subclass');
  }

  /**
   * Regenera un escudo her├íldico con la misma configuraci├│n.
   */
  async regenerateCoatOfArms(previousResult: HeraldryGenerationResult, config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    throw new Error('This method should be overridden in a subclass');
  }

  /**
   * Obtiene el estado actual de una generaci├│n en curso.
   */
  async getGenerationStatus(generationId: string): Promise<{
    status: HeraldryGenerationStatus;
    progress?: number;
    error?: string;
  }> {
    throw new Error('This method should be overridden in a subclass');
  }

  /**
   * Manejo uniforme de errores de proveedor.
   */
  protected abstract handleError(error: any): string;
}
/**
 * Proveedor de IA usando OpenAI.
 */
class OpenAIHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return {
      success: false,
      error: 'OpenAI provider requires backend implementation. Use HeraldryImageProvider interface.'
    };
  }

  async regenerateCoatOfArms(previousResult: HeraldryGenerationResult, config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return {
      success: false,
      error: 'OpenAI provider requires backend implementation.'
    };
  }

  async getGenerationStatus(generationId: string): Promise<{
    status: HeraldryGenerationStatus;
    progress?: number;
    error?: string;
  }> {
    return { status: 'idle' };
  }

  protected handleError(error: any): string {
    if (error?.response?.status === 429) {
      return 'L├¡mite de tasa de requests excedido. Por favor, intente nuevamente.'
    }
    return 'Error al generar el escudo her├íldico. Por favor, intente nuevamente.'
  }
}
/**
 * Proveedor de IA usando Anthropic.
 */
class AnthropicHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return {
      success: false,
      error: 'Anthropic provider requires backend implementation.'
    };
  }

  async regenerateCoatOfArms(previousResult: HeraldryGenerationResult, config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return {
      success: false,
      error: 'Anthropic provider requires backend implementation.'
    };
  }

  async getGenerationStatus(generationId: string): Promise<{
    status: HeraldryGenerationStatus;
    progress?: number;
    error?: string;
  }> {
    return { status: 'idle' };
  }

  protected handleError(error: any): string {
    return 'Error al generar el escudo her├íldico. Por favor, intente nuevamente.'
  }
}
/**
 * Proveedor de IA usando Google Vertex AI.
 */
class GoogleVertexHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return {
      success: false,
      error: 'Google Vertex provider requires backend implementation.'
    };
  }

  async regenerateCoatOfArms(previousResult: HeraldryGenerationResult, config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return {
      success: false,
      error: 'Google Vertex provider requires backend implementation.'
    };
  }

  async getGenerationStatus(generationId: string): Promise<{
    status: HeraldryGenerationStatus;
    progress?: number;
    error?: string;
  }> {
    return { status: 'idle' };
  }

  protected handleError(error: any): string {
    return 'Error al generar el escudo her├íldico. Por favor, intente nuevamente.'
  }
}
/**
 * Proveedor de IA usando Azure OpenAI.
 */
class AzureOpenAIHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return {
      success: false,
      error: 'Azure OpenAI provider requires backend implementation.'
    };
  }

  async regenerateCoatOfArms(previousResult: HeraldryGenerationResult, config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return {
      success: false,
      error: 'Azure OpenAI provider requires backend implementation.'
    };
  }

  async getGenerationStatus(generationId: string): Promise<{
    status: HeraldryGenerationStatus;
    progress?: number;
    error?: string;
  }> {
    return { status: 'idle' };
  }

  protected handleError(error: any): string {
    if (error?.status === 429) {
      return 'L├¡mite de requests de Azure OpenAI excedido.'
    }
    return 'Error al generar el escudo her├íldico.'
  }
}
/**
 * Proveedor de IA personalizable.
 * Permite a los usuarios configurar su propio proveedor.
 */
class CustomHeraldryProvider extends BaseHeraldryImageProvider {
  async generateCoatOfArms(config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return {
      success: false,
      error: 'Custom provider requires backend implementation with specific API configuration.'
    };
  }

  async regenerateCoatOfArms(previousResult: HeraldryGenerationResult, config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return {
      success: false,
      error: 'Custom provider requires backend implementation.'
    };
  }

  async getGenerationStatus(generationId: string): Promise<{
    status: HeraldryGenerationStatus;
    progress?: number;
    error?: string;
  }> {
    return { status: 'idle' };
  }

  protected handleError(error: any): string {
    return 'Error en el proveedor de IA personalizado.'
  }

  /** 
 * Proveedor gratuito y ligero - Sin API keys necesarias
 * Proporciona descripciones her├íldicas b├ísicas para demostraci├│n y testing
 */
class FreeHeraldryProvider extends BaseHeraldryImageProvider {
  async _generateCoatOfArms(_config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    const surnames = _config.surnames || ['Desconocido'];
    const familyName = _config.familyName || 'Familia';
    
    const prompt = `Crear escudo her├íldico original para el nombre ${familyName} con apellidos ${surnames.join(', ')}. 
      Estilo medieval espa├▒ol, cuarteles equilibrados, texturas grabadas, 
      colores antique gold y burgundy, y un lema familiar incluido.
    `;

    return {
      success: true,
      imagePrompt: prompt,
      imageProvider: 'free-heraldry-provider',
      generationTime: Date.now()
    };
  }

  async _regenerateCoatOfArms(_previousResult: HeraldryGenerationResult, _config: HeraldryGenerationConfig): Promise<HeraldryGenerationResult> {
    return this._generateCoatOfArms(_config);
  }

  async _getGenerationStatus(_generationId: string): Promise<{
    status: HeraldryGenerationStatus;
    progress?: number;
    error?: string;
  }> {
    return { status: 'idle', progress: 0 };
  }

  protected _handleError(_error: any): string {
    return 'Error en el proveedor de IA personalizado.';
  }
}
