import { blankCard, LAYOUTS, type Card, type Layout } from '../../shared/schema';
import { AssetField, Check, DurationField, ListField } from './fields';

export const LAYOUT_LABEL: Record<Layout, string> = {
  exercise: 'Exercise',
  text: 'Text (teleprompter)',
  title: 'Title',
  image: 'Image',
};

export function CardForm({
  deckId,
  card,
  onChange,
  assets,
  onAssetsChanged,
  defaultDuration,
}: {
  deckId: string;
  card: Card;
  onChange: (c: Card) => void;
  assets: string[];
  onAssetsChanged: () => void;
  defaultDuration: number | null;
}) {
  // Merge a partial update, keeping the discriminant narrow.
  const set = (patch: Partial<Card>) => onChange({ ...card, ...patch } as Card);

  const changeLayout = (layout: Layout) => {
    if (layout === card.layout) return;
    const fresh = blankCard(layout, card.duration ?? defaultDuration);
    // Carry over what both layouts share so switching isn't destructive.
    const carry: Record<string, unknown> = { id: card.id, duration: card.duration, notes: card.notes };
    if ('title' in card && card.title) carry.title = card.title;
    if ('image' in card && 'image' in fresh) carry.image = card.image;
    onChange({ ...fresh, ...carry } as Card);
  };

  return (
    <div className="panel">
      <div className="form-grid wide">
        <label className="field">
          Layout
          <select value={card.layout} onChange={(e) => changeLayout(e.target.value as Layout)}>
            {LAYOUTS.map((l) => (
              <option key={l} value={l}>
                {LAYOUT_LABEL[l]}
              </option>
            ))}
          </select>
        </label>
        <DurationField value={card.duration} onChange={(duration) => set({ duration })} fallback={defaultDuration ?? 30} />
      </div>

      {card.layout === 'exercise' && (
        <>
          <label className="field">
            Name
            <input value={card.title} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <div className="form-grid">
            <label className="field">
              Reps (optional)
              <input value={card.reps} placeholder="e.g. 10 reps" onChange={(e) => set({ reps: e.target.value })} />
            </label>
            <Check label="Both sides" hint="Plays twice: left, then right" checked={card.sides} onChange={(sides) => set({ sides })} />
          </div>
          <ListField label="Form cues" items={card.cues} onChange={(cues) => set({ cues })} placeholder="Short cue, e.g. Keep your back flat" />
          <AssetField deckId={deckId} value={card.image} onChange={(image) => set({ image })} assets={assets} onAssetsChanged={onAssetsChanged} />
        </>
      )}

      {card.layout === 'text' && (
        <>
          <label className="field">
            Heading (optional)
            <input value={card.title} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <label className="field">
            Text
            <textarea rows={8} value={card.body} onChange={(e) => set({ body: e.target.value })} />
          </label>
          <div className="form-grid">
            <label className="field">
              Size
              <select value={card.size} onChange={(e) => set({ size: e.target.value as 'md' | 'lg' | 'xl' })}>
                <option value="md">Medium</option>
                <option value="lg">Large</option>
                <option value="xl">Huge</option>
              </select>
            </label>
            <label className="field">
              Align
              <select value={card.align} onChange={(e) => set({ align: e.target.value as 'start' | 'center' })}>
                <option value="start">Left</option>
                <option value="center">Center</option>
              </select>
            </label>
          </div>
        </>
      )}

      {card.layout === 'title' && (
        <>
          <label className="field">
            Title
            <input value={card.title} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <label className="field">
            Subtitle
            <textarea rows={3} value={card.subtitle} onChange={(e) => set({ subtitle: e.target.value })} />
          </label>
        </>
      )}

      {card.layout === 'image' && (
        <>
          <label className="field">
            Title (optional)
            <input value={card.title} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <AssetField deckId={deckId} value={card.image} onChange={(image) => set({ image })} assets={assets} onAssetsChanged={onAssetsChanged} />
          <label className="field">
            Caption
            <textarea rows={3} value={card.caption} onChange={(e) => set({ caption: e.target.value })} />
          </label>
        </>
      )}

      <label className="field">
        Notes
        <textarea rows={2} value={card.notes} placeholder="Reminders for you. Shown while playing if “Show notes” is on." onChange={(e) => set({ notes: e.target.value })} />
      </label>
    </div>
  );
}
