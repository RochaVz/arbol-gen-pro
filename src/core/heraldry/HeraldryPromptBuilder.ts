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
