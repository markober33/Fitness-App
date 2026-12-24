import { ArrowLeft, Check, CopyPlus, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useApp } from '../context';
import { uid } from '../model';
import { Button, Chip, Field, IconButton, Row, Sheet, Stack, Txt, useTheme } from '../ui';
import { findMovements, movements } from './library';
import { logWorkout, parseAmount, records, saveRoutine, type Routine, volume } from './model';

type Draft = { id: string; exercise: string; reps: string; kg: string };
type EditorProps = {
  template?: Routine;
  routine: boolean;
  close: () => void;
};

function Library({ choose, cancel }: { choose: (exercise: string) => void; cancel: () => void }) {
  const t = useTheme();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('All');
  const matches = findMovements(q, category);
  const custom =
    q.trim() && !movements.some((m) => m.name.toLowerCase() === q.trim().toLowerCase());
  return (
    <>
      <Button label="Back to sets" small variant="ghost" icon={ArrowLeft} onPress={cancel} />
      <Field
        label="Search exercises"
        value={q}
        placeholder="Try bench press"
        maxLength={60}
        onChangeText={setQ}
      />
      <Row wrap gap={6}>
        {['All', 'Push', 'Pull', 'Legs', 'Core'].map((group) => (
          <Chip
            label={group}
            key={group}
            selected={group === category}
            onPress={() => setCategory(group)}
          />
        ))}
      </Row>
      {!matches.length && (
        <Txt color={t.muted}>No matches in this group. Try another search or group.</Txt>
      )}
      {!!custom && (
        <Button
          label="Add as custom exercise"
          icon={Plus}
          variant="soft"
          onPress={() => choose(q.trim())}
        />
      )}
      {matches.map((move) => (
        <Pressable
          key={move.name}
          accessibilityRole="button"
          accessibilityLabel={'Add ' + move.name}
          onPress={() => choose(move.name)}
          style={({ pressed }) => ({
            opacity: pressed ? 0.55 : 1,
            borderBottomWidth: 1,
            borderColor: t.line,
            paddingBottom: 14,
          })}
        >
          <Row>
            <Stack style={{ flex: 1 }} gap={4}>
              <Txt weight={700} size={16}>
                {move.name}
              </Txt>
              <Txt size={13} color={t.muted}>
                {move.cue}
              </Txt>
            </Stack>
            <Plus color={t.accent} size={20} />
          </Row>
        </Pressable>
      ))}
    </>
  );
}

export function StrengthEditor({ template, routine, close }: EditorProps) {
  const t = useTheme();
  const { state, update, notify } = useApp();
  const [id] = useState(() => (routine ? (template?.id ?? 'routine-' + uid()) : 'lift-' + uid()));
  const [name, setName] = useState(template?.name ?? (routine ? '' : 'Strength workout'));
  const [minutes, setMinutes] = useState(template?.id === 'routine-upper' ? '45' : '');
  const [sets, setSets] = useState<Draft[]>(
    () =>
      template?.sets.map(({ exercise, reps, kg }) => ({
        id: uid(),
        exercise,
        reps: String(reps),
        kg: String(kg),
      })) ?? [],
  );
  const [error, setError] = useState('');
  const [library, setLibrary] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [alsoSave, setAlsoSave] = useState(false);
  const title = routine ? (template ? 'Edit routine' : 'New routine') : 'Log strength';
  const parsed = sets.map(({ exercise, reps, kg }) => ({
    exercise,
    reps: parseAmount(reps),
    kg: parseAmount(kg),
  }));
  const total = volume(parsed);
  const best = records(state.training.workouts);
  function changed() {
    setDirty(true);
    setError('');
  }
  function add(exercise: string) {
    const baseline = state.training.workouts
      .find((w) => w.sets.some((s) => s.exercise === exercise))
      ?.sets.find((s) => s.exercise === exercise);
    setSets([
      ...sets,
      { id: uid(), exercise, reps: String(baseline?.reps ?? 8), kg: String(baseline?.kg ?? 0) },
    ]);
    setLibrary(false);
    changed();
  }
  function edit(id: string, patch: Partial<Draft>) {
    setSets(sets.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    changed();
  }
  function save() {
    try {
      const data = { id, name, sets: parsed };
      let message = template ? 'Routine updated' : 'Routine saved';
      if (routine) {
        update((s) => ({ ...s, training: saveRoutine(s.training, data) }));
      } else {
        const workout = { ...data, minutes: parseAmount(minutes), time: Date.now() };
        const copyId = 'routine-' + uid();
        update((s) => {
          const next = logWorkout(s.training, workout);
          return { ...s, training: alsoSave ? saveRoutine(next, { ...data, id: copyId }) : next };
        });
        const improved = records([workout]).filter((r) =>
          best.some(
            (prev) =>
              prev.exercise.toLowerCase() === r.exercise.toLowerCase() &&
              (prev.kg < r.kg || (prev.kg === r.kg && prev.reps < r.reps)),
          ),
        );
        message = improved.length
          ? 'Personal record · ' + improved[0].exercise
          : alsoSave
            ? 'Workout and routine saved'
            : 'Workout saved to history';
      }
      close();
      notify(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Check your sets and try again.');
    }
  }

  function requestClose() {
    if (library) setLibrary(false);
    else if (dirty) setConfirm(true);
    else close();
  }
  return (
    <Sheet visible title={library ? 'Exercise library' : title} onClose={requestClose}>
      {confirm ? (
        <Stack>
          <Txt weight={700} size={17}>
            Discard your changes?
          </Txt>
          <Button label="Keep editing" onPress={() => setConfirm(false)} />
          <Button variant="danger" label="Discard changes" onPress={close} />
        </Stack>
      ) : library ? (
        <Library choose={add} cancel={() => setLibrary(false)} />
      ) : (
        <>
          <Field
            label={routine ? 'Routine name' : 'Workout name'}
            value={name}
            placeholder="Upper body"
            maxLength={60}
            onChangeText={(v) => {
              changed();
              setName(v);
            }}
          />
          {!routine && (
            <Field
              keyboardType="decimal-pad"
              label="Minutes"
              value={minutes}
              placeholder="45"
              onChangeText={(v) => {
                changed();
                setMinutes(v);
              }}
            />
          )}
          <Row wrap>
            <Txt size={17} weight={700}>
              {sets.length} {sets.length === 1 ? 'set' : 'sets'}
            </Txt>
            {Number.isFinite(total) && total > 0 && (
              <Txt color={t.accent} weight={700}>
                {total.toLocaleString()} kg volume
              </Txt>
            )}
          </Row>
          <Txt size={13} color={t.muted}>
            Enter external load in kg, or 0 for bodyweight. Adjust every set to your ability.
          </Txt>
          {sets.map((set, i) => {
            const first = sets[i - 1]?.exercise !== set.exercise;
            const cue = first && movements.find((m) => m.name === set.exercise)?.cue;
            const previous =
              first && best.find((b) => b.exercise.toLowerCase() === set.exercise.toLowerCase());
            return (
              <Stack key={set.id} gap={6}>
                {first && (
                  <>
                    <Txt weight={700} size={16}>
                      {set.exercise}
                    </Txt>
                    {cue && (
                      <Txt size={13} color={t.muted}>
                        {cue}
                      </Txt>
                    )}
                    {previous && (
                      <Txt color={t.accent} size={13} weight={600}>
                        Best · {previous.reps} reps × {previous.kg} kg
                      </Txt>
                    )}
                  </>
                )}
                <Row gap={6} style={{ alignItems: 'flex-end' }}>
                  <Txt color={t.muted} weight={600} style={{ paddingBottom: 12, minWidth: 18 }}>
                    {i + 1}
                  </Txt>
                  <View style={{ flex: 1 }}>
                    <Field
                      label="Reps"
                      keyboardType="number-pad"
                      accessibilityLabel={'Set ' + (i + 1) + ' reps'}
                      value={set.reps}
                      onChangeText={(v) => edit(set.id, { reps: v })}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field
                      label="Kg"
                      keyboardType="decimal-pad"
                      accessibilityLabel={'Set ' + (i + 1) + ' weight'}
                      value={set.kg}
                      onChangeText={(v) => edit(set.id, { kg: v })}
                    />
                  </View>
                  {sets.length < 100 && (
                    <IconButton
                      label={'Repeat set ' + (i + 1)}
                      icon={CopyPlus}
                      onPress={() => {
                        changed();
                        setSets([
                          ...sets.slice(0, i + 1),
                          { ...set, id: uid() },
                          ...sets.slice(i + 1),
                        ]);
                      }}
                    />
                  )}
                  <IconButton
                    label={'Remove set ' + (i + 1)}
                    icon={Trash2}
                    onPress={() => {
                      changed();
                      setSets(sets.filter((s) => s.id !== set.id));
                    }}
                  />
                </Row>
              </Stack>
            );
          })}
          {sets.length < 100 && (
            <Button
              label="Add exercise"
              variant="soft"
              icon={Plus}
              onPress={() => setLibrary(true)}
            />
          )}
          {!routine && (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: alsoSave }}
              accessibilityLabel="Also save as a new routine"
              onPress={() => {
                changed();
                setAlsoSave(!alsoSave);
              }}
              style={{ paddingVertical: 10 }}
            >
              <Row gap={8}>
                <View
                  style={{
                    height: 20,
                    width: 20,
                    borderRadius: 5,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: alsoSave ? t.lime : t.muted,
                    backgroundColor: alsoSave ? t.lime : t.card,
                  }}
                >
                  {alsoSave && <Check size={15} color="#11150d" />}
                </View>
                <Txt weight={600} style={{ flex: 1 }}>
                  Also save as a new routine
                </Txt>
              </Row>
            </Pressable>
          )}
          {error && <Txt color={t.danger}>{error}</Txt>}
          <Button label={routine ? 'Save routine' : 'Save workout'} variant="lime" onPress={save} />
        </>
      )}
    </Sheet>
  );
}
