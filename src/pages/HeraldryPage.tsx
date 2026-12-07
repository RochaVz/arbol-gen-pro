import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store';
import { useHeraldryStore } from '../core/heraldry/store';
import { Input, Button } from '../shared/components/ui';
import { Shield, Palette } from 'lucide-react';


export function HeraldryPage() {
  const navigate = useNavigate();
  const { persons, activeTreeId, trees } = useAppStore();
  const { addToast } = useToastStore();
  const { generateCoatOfArms, regenerateCoatOfArms, getGenerationState } = useHeraldryStore();

  const [familyName, setFamilyName] = useState('');
  const [surnames, setSurnames] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<'ivory' | 'parchment' | 'walnut' | 'antiqueGold' | 'olive' | 'sepia' | 'burgundy'[]>(['ivory', 'antiqueGold']);
  const [selectedStyle, setSelectedStyle] = useState<'spanish-medieval' | 'european-classic' | 'portuguese-royal' | 'custom'>('spanish-medieval');
  const [motto, setMotto] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState<'idle' | 'analyzing' | 'generating' | 'processing'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  const activeTree = useMemo(
    () => trees.find((t) => t.id === activeTreeId) || trees[0] || { name: 'Mi Árbol', id: '' },
    [trees]
  );

  useEffect(() => {
    if (activeTreeId) {
      const state = getGenerationState(activeTreeId);
      if (state.status !== 'idle') {
        setGenerationStep(state.status);
      }
    }
  }, [activeTreeId, getGenerationState]);

  const handleIdentifySurnames = () => {
    if (!activeTreeId) {
      setError('Primero debe tener un árbol activo');
      return;
    }
    setError(null);
    setGenerationStep('analyzing');
    setTimeout(() => {
      setGenerationStep('generating');
    }, 1500);
  };

  const handleGenerate = () => {
    if (!activeTreeId) {
      setError('Primero debe tener un árbol activo');
      return;
    }
    if (surnames.length < 1) {
      setError('Ingrese al menos un apellido');
      return;
    }
    if (!familyName.trim()) {
      setError('Ingrese un nombre de familia');
      return;
    }

    setIsGenerating(true);
    setGenerationStep('generating');
    setError(null);

    generateCoatOfArms(
      activeTreeId,
      familyName,
      surnames,
      { selectedColors, selectedStyle, selectedSymbols: ['lion'], motto }
    ).then((result: any) => {
      if (result.success) {
        setGenerationStep('completed');
        addToast('¡Escudo generado exitosamente!', 'success');
      } else {
        setError(result.error || 'Error desconocido');
        setGenerationStep('failed');
        addToast('Error al generar el escudo', 'error');
      }
    }).finally(() => {
      setIsGenerating(false);
    });
  };

  const handleRegenerate = () => {
    setIsGenerating(true);
    setGenerationStep('processing');
    setError(null);

    regenerateCoatOfArms(
      activeTreeId,
      { selectedColors, selectedStyle, selectedSymbols: ['lion'], motto }
    ).then((result: any) => {
      if (result.success) {
        setGenerationStep('completed');
        addToast('Escudo regenerado exitosamente', 'success');
      } else {
        setError(result.error || 'Error desconocido');
        setGenerationStep('failed');
        addToast('Error al regenerar', 'error');
      }
    }).finally(() => {
      setIsGenerating(false);
    });
  };

  return null;
}