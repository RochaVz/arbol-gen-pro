import { Shield } from 'lucide-react';

export function HeraldryPage() {
  return (
    <div className="max-w-2xl mx-auto">
      <section className="vintage-card rounded-2xl p-8 text-center">
        <Shield className="mx-auto mb-4 h-12 w-12 text-primary-600" aria-hidden="true" />
        <h1 className="text-3xl font-bold">Heráldica familiar</h1>
        <p className="mt-3 text-fg-secondary">
          La generación de escudos está en desarrollo y aún no se encuentra disponible.
        </p>
      </section>
    </div>
  );
}
