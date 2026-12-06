import React, { useState } from 'react';
import { ArrowLeft, Plus, RotateCw } from 'lucide-react';
import { useStudy } from '../context/StudyContext';
import { CardMastery } from '../types/study';

export function FlashcardsView() {
  const { decks, subjects, addDeck, addFlashcard, rateFlashcard } = useStudy();

  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const [creatingDeck, setCreatingDeck] = useState(false);
  const [deckTitle, setDeckTitle] = useState('');
  const [deckSubject, setDeckSubject] = useState(subjects[0]?.id ?? '');
  const [deckDesc, setDeckDesc] = useState('');

  const [newFront, setNewFront] = useState('');
  const [newBack, setNewBack] = useState('');

  const activeDeck = decks.find((d) => d.id === selectedDeckId) ?? null;

  const handleCreateDeck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckTitle.trim()) return;
    const id = addDeck({
      title: deckTitle,
      subjectId: deckSubject,
      description: deckDesc,
    });
    setDeckTitle('');
    setDeckDesc('');
    setCreatingDeck(false);
    setSelectedDeckId(id);
    setCardIndex(0);
    setFlipped(false);
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDeck || !newFront.trim() || !newBack.trim()) return;
    addFlashcard(activeDeck.id, newFront, newBack);
    setNewFront('');
    setNewBack('');
  };

  const handleRate = (mastery: CardMastery) => {
    if (!activeDeck) return;
    const card = activeDeck.cards[cardIndex];
    if (!card) return;
    rateFlashcard(activeDeck.id, card.id, mastery);
    setFlipped(false);
    if (cardIndex < activeDeck.cards.length - 1) {
      setCardIndex((i) => i + 1);
    } else {
      setCardIndex(0);
    }
  };

  if (activeDeck) {
    const sub = subjects.find((s) => s.id === activeDeck.subjectId);
    const currentCard = activeDeck.cards[cardIndex] ?? null;
    const masteredCount = activeDeck.cards.filter((c) => c.mastery === 'Mastered').length;

    return (
      <div className="max-w-[900px] mx-auto px-6 py-7 space-y-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => {
              setSelectedDeckId(null);
              setFlipped(false);
              setCardIndex(0);
            }}
            className="inline-flex items-center gap-1.5 text-[13px] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
          >
            <ArrowLeft className="w-4 h-4" />
            All decks
          </button>
          <span className="font-mono-tabular text-[12.5px] text-[var(--ink-muted)]">
            {masteredCount}/{activeDeck.cards.length} mastered
          </span>
        </div>

        <div>
          <p className="text-[12.5px] text-[var(--ink-muted)]">{sub?.code} · {sub?.name}</p>
          <h1 className="font-display text-[24px] font-semibold text-[var(--ink-primary)]">
            {activeDeck.title}
          </h1>
        </div>

        {/* Interactive Flip Card */}
        {currentCard ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-[12.5px] font-mono-tabular text-[var(--ink-muted)]">
              <span>
                Card {cardIndex + 1} of {activeDeck.cards.length}
              </span>
              <span>Status: {currentCard.mastery}</span>
            </div>

            <button
              onClick={() => setFlipped((f) => !f)}
              className="w-full min-h-[260px] card-surface rounded-2xl p-8 flex flex-col items-center justify-center text-center hover:border-[var(--accent-lavender)] transition-all duration-150 cursor-pointer"
            >
              <p className="text-[11.5px] font-mono-tabular text-[var(--ink-muted)] mb-3">
                {flipped ? 'ANSWER' : 'PROMPT'} · Click to flip
              </p>
              <p className="font-display text-[20px] sm:text-[22px] font-medium text-[var(--ink-primary)] max-w-xl leading-relaxed">
                {flipped ? currentCard.back : currentCard.front}
              </p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-[12px] text-[var(--accent-lavender)]">
                <RotateCw className="w-3.5 h-3.5" />
                {flipped ? 'Show question' : 'Reveal answer'}
              </span>
            </button>

            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => handleRate('New')}
                className="h-10 px-4 rounded-lg border border-[var(--border-hairline)] text-[13px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                Needs review
              </button>
              <button
                onClick={() => handleRate('Learning')}
                className="h-10 px-4 rounded-lg bg-[var(--accent-blue-soft)] text-[var(--accent-blue)] text-[13px] font-medium hover:opacity-90"
              >
                Good
              </button>
              <button
                onClick={() => handleRate('Mastered')}
                className="h-10 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium hover:opacity-95"
              >
                Mastered
              </button>
            </div>
          </div>
        ) : (
          <div className="card-surface rounded-2xl p-10 text-center text-[14px] text-[var(--ink-muted)]">
            This deck has no cards yet. Add your first card below.
          </div>
        )}

        {/* Add Card Form */}
        <form onSubmit={handleAddCard} className="card-surface rounded-2xl p-5 space-y-3">
          <h2 className="font-display text-[15px] font-semibold text-[var(--ink-primary)]">
            Add Flashcard to Deck
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              type="text"
              value={newFront}
              onChange={(e) => setNewFront(e.target.value)}
              placeholder="Front (question or term)"
              className="h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)]"
            />
            <input
              required
              type="text"
              value={newBack}
              onChange={(e) => setNewBack(e.target.value)}
              placeholder="Back (definition or proof)"
              className="h-10 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px] text-[var(--ink-primary)]"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[var(--ink-primary)] text-[var(--bg-surface)] text-[13px] font-medium inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              Add card
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-[1180px] mx-auto px-6 py-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
            Flashcards
          </h1>
          <p className="text-[14px] text-[var(--ink-secondary)] mt-0.5">
            Active recall decks linked to your upcoming exams.
          </p>
        </div>
        <button
          onClick={() => setCreatingDeck((v) => !v)}
          className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          New deck
        </button>
      </div>

      {creatingDeck && (
        <form onSubmit={handleCreateDeck} className="card-surface rounded-2xl p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              type="text"
              value={deckTitle}
              onChange={(e) => setDeckTitle(e.target.value)}
              placeholder="Deck title..."
              className="sm:col-span-2 h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13.5px]"
            />
            <select
              value={deckSubject}
              onChange={(e) => setDeckSubject(e.target.value)}
              className="h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px]"
            >
              <option value="">General</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code}
                </option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={deckDesc}
            onChange={(e) => setDeckDesc(e.target.value)}
            placeholder="Brief description..."
            className="w-full h-9 px-3 rounded-lg bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[13px]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCreatingDeck(false)}
              className="px-3.5 py-1.5 rounded-lg text-[13px] text-[var(--ink-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium"
            >
              Create deck
            </button>
          </div>
        </form>
      )}

      {decks.length === 0 ? (
        <div className="card-surface rounded-2xl p-12 text-center space-y-3">
          <h2 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            No flashcard decks yet
          </h2>
          <p className="text-[14px] text-[var(--ink-secondary)]">
            Create your first deck to build active recall cards for your subjects.
          </p>
          <button
            onClick={() => setCreatingDeck(true)}
            className="h-9 px-4 rounded-lg bg-[var(--accent-lavender)] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Create your first deck
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {decks.map((deck) => {
            const sub = subjects.find((s) => s.id === deck.subjectId);
            const mastered = deck.cards.filter((c) => c.mastery === 'Mastered').length;
            const pct = deck.cards.length
              ? Math.round((mastered / deck.cards.length) * 100)
              : 0;
            return (
              <button
                key={deck.id}
                onClick={() => {
                  setSelectedDeckId(deck.id);
                  setCardIndex(0);
                  setFlipped(false);
                }}
                className="text-left card-surface rounded-2xl p-5 hover:border-[var(--accent-lavender)] transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <p className="text-[12px] text-[var(--ink-muted)] font-mono-tabular">
                    {sub ? `${sub.code} · ` : ''}
                    {deck.cards.length} cards
                  </p>
                  <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">
                    {deck.title}
                  </h2>
                  <p className="text-[13px] text-[var(--ink-secondary)]">
                    {deck.description}
                  </p>
                </div>
                <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
                  <div className="flex justify-between text-[12px] text-[var(--ink-muted)]">
                    <span>Mastery</span>
                    <span className="font-mono-tabular">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[var(--accent-lavender)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
