import { lazy, useEffect, useRef, useState } from 'react';
import PersonaEditor from './components/PersonaEditor';
import PersonaSelector from './components/PersonaSelector';
import Divider from '../../../components/common/Divider/Divider';

import { savePersonasData } from './helper';
import { DISCORDIA_EVENTS } from '../../../events/eventTypes';

import { eventSource } from '../../../st/script';
import { personasModule } from '../../../st/personas';
const SettingsFrame = lazy(() => import('../base/Base'));

type SillyPersona = Record<string, string>;
type SillyPersonaDescription = Record<
  string,
  {
    depth: number;
    description: string;
    lorebook: string;
    position: number;
    role: number;
    title: string;
  }
>;

const PersonaSettings = () => {
  const [personas, setPersonas] = useState<FullPersona[]>(() => {
    const personaList =
      (SillyTavern.getContext().powerUserSettings.personas as SillyPersona) ??
      [];
    const descriptions =
      (SillyTavern.getContext().powerUserSettings
        .persona_descriptions as SillyPersonaDescription) ?? {};
    return Object.entries(personaList).map(([avatar, name]) => ({
      avatar,
      name,
      ...descriptions[avatar]!,
    }));
  });
  const [selectedPersona, setSelectedPersona] = useState<string>(
    () => personasModule.user_avatar || 'user-default.png',
  );
  const [defaultPersona, setDefaultPersona] = useState<string>(
    SillyTavern.getContext().powerUserSettings.default_persona ||
      'user-default.png',
  );
  const [avatarRefreshNonce, setAvatarRefreshNonce] = useState(() =>
    Date.now(),
  );

  const personasRef = useRef(personas);

  useEffect(() => {
    personasRef.current = personas;
  }, [personas]);

  useEffect(() => {
    return () => {
      savePersonasData(personasRef.current);
      eventSource.emit(DISCORDIA_EVENTS.PERSONA_REFRESH);
    };
  }, []);

  return (
    <SettingsFrame title="Persona Settings">
      <div className="settings-section">
        <div className="pt-2">
          <PersonaSelector
            personas={personas}
            selectedPersona={selectedPersona}
            setSelectedPersona={setSelectedPersona}
            setPersonas={setPersonas}
            defaultPersona={defaultPersona}
            avatarRefreshNonce={avatarRefreshNonce}
          />
        </div>

        <Divider />

        <div>
          <PersonaEditor
            personas={personas}
            selectedPersona={selectedPersona}
            setPersonas={setPersonas}
            defaultPersona={defaultPersona}
            setDefaultPersona={setDefaultPersona}
            avatarRefreshNonce={avatarRefreshNonce}
            onAvatarUpdated={() => setAvatarRefreshNonce(Date.now())}
          />
        </div>
      </div>
    </SettingsFrame>
  );
};

export default PersonaSettings;
