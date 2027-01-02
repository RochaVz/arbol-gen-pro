import { useParams, useNavigate } from 'react-router-dom';
import { usePersonStore } from '../store';
import { PersonProfileContainer } from '../features/person/PersonProfileContainer';

export function PersonPage() {
  const { personId } = useParams<{ personId: string }>();
  const navigate = useNavigate();
  const persons = usePersonStore((state) => state.persons);
  const relationships = usePersonStore((state) => state.relationships);
  const events = usePersonStore((state) => state.events);
  const photos = usePersonStore((state) => state.photos);
  const load = usePersonStore((state) => state.load);

  if (!personId) {
    navigate('/tree');
    return null;
  }

  return (
    <PersonProfileContainer
      key={personId}
      personId={personId}
      persons={persons}
      relationships={relationships}
      events={events}
      photos={photos}
      onSelectPerson={(id) => navigate(`/person/${id}`)}
      onBack={() => navigate('/tree')}
      onRefresh={load}
    />
  );
}
