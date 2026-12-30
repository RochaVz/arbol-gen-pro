/**
 * HeraldryPromptBuilder - Servicio especializado para construir prompts heráldicos
 *
 * Construye prompts a partir de:
 * - Apellidos.
 * - Nombre de familia.
 * - Preferencias de colores.
 * - Simbología seleccionada.
 * - Estilo histórico.
 * - Lema familiar.
 * - Configuración visual.
 *
 * Importante: No inventar relaciones históricas entre apellidos.
 * La simbología debe ser una propuesta artística, salvo que existan
 * fuentes documentales verificables.
 */
export type HeraldryColor =
  | 'ivory'
  | 'parchment'
  | 'walnut'
  | 'antiqueGold'
  | 'olive'
  | 'sepia'
  | 'burgundy';

export type HeraldryStyle =
  | 'spanish-medieval'
  | 'european-classic' 
  | 'portuguese-royal'
  | 'custom';

export interface HeraldrySymbol {
  name: string;
  description: string;
  category: 'charge' | 'ordinary' | 'ordinary-division' | 'metal' | 'fur' | 'tincture';
}

export interface HeraldryPromptBuilderConfig {
  familyName: string;
  surnames: string[];
  selectedColors: HeraldryColor[];
  selectedStyle: HeraldryStyle;
  selectedSymbols: HeraldrySymbol[];
  motto?: string;
  historicalContext?: boolean;
}

export class HeraldryPromptBuilder {
  private readonly config: HeraldryPromptBuilderConfig;

  private constructor(config: HeraldryPromptBuilderConfig) {
    this.config = config;
  }

  static create(config: HeraldryPromptBuilderConfig): HeraldryPromptBuilder {
    return new HeraldryPromptBuilder(config);
  }

  build(): string {
    const { familyName, surnames, selectedColors, selectedStyle, selectedSymbols, motto } = this.config;
    const symbolNames = selectedSymbols.map((symbol) =>
      typeof symbol === 'string' ? symbol : symbol.name
    );

    return [
      `Escudo heráldico para la familia ${familyName}.`,
      `Apellidos de referencia: ${surnames.join(', ') || 'no especificados'}.`,
      `Estilo visual: ${selectedStyle}.`,
      `Paleta: ${selectedColors.join(', ')}.`,
      `Símbolos sugeridos: ${symbolNames.join(', ') || 'ninguno'}.`,
      motto ? `Lema: "${motto}".` : '',
      'Evitar atribuir origen histórico o simbología documentada que no haya sido verificada.',
    ].filter(Boolean).join('\n');
  }
}
