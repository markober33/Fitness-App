import { useEffect, useState } from 'react';
import { View, Platform } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { launchImageLibraryAsync } from 'expo-image-picker';
import {
  ArrowLeft,
  Barcode,
  BookOpen,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
  Share2,
  Trash2,
  Utensils,
} from 'lucide-react-native';
import { mockFoodPhoto } from './adapters';
import {
  foods,
  lookup,
  totals,
  uid,
  offsetDay,
  sameDay,
  recipeError,
  nutrients,
  type Meal,
  type Recipe,
} from './model';
import { parseAmount } from './training/model';
import { useApp } from './context';
import {
  Button,
  Card,
  Chip,
  Field,
  Heading,
  IconButton,
  Row,
  Sheet,
  Stack,
  Tap,
  Txt,
  useTheme,
  useWide,
} from './ui';
import { problem } from './store';

const blank: Recipe = {
  name: '',
  id: '',
  kcal: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  servings: 1,
  ingredients: '',
  instructions: '',
};
const categories = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
const labels = {
  kcal: 'Calories (kcal)',
  protein: 'Protein (g)',
  carbs: 'Carbs (g)',
  fat: 'Fat (g)',
};
const number = (v: number) => Math.round(v * 10) / 10;
type Mode = 'find' | 'photo' | 'barcode' | 'meal' | 'recipe';
function FoodForm({
  item,
  day,
  mode,
  back,
  close,
}: {
  item: Recipe | Meal;
  day: number;
  mode: 'meal' | 'recipe';
  back: () => void;
  close: () => void;
}) {
  const t = useTheme();
  const { update, notify } = useApp();
  const recipe = mode === 'recipe';
  const [name, setName] = useState(item.name);
  const [servings, setServings] = useState(String(item.servings));
  const [ingredients, setIngredients] = useState(item.ingredients);
  const [instructions, setInstructions] = useState(item.instructions);
  const [macros, setMacros] = useState(() =>
    Object.fromEntries(nutrients.map((k) => [k, item.name ? String(item[k]) : ''])),
  );
  const [portion, setPortion] = useState('portion' in item ? String(item.portion) : '1');
  const [meal, setMeal] = useState(
    'meal' in item ? item.meal : categories[Math.min(2, Math.floor(new Date().getHours() / 8))],
  );
  const [error, fail] = useState('');
  const qty = parseAmount(portion);
  const kcal = parseAmount(macros.kcal);
  function save() {
    const food: Recipe = {
      id: recipe && item.id ? item.id : uid(),
      name: name.trim(),
      servings: parseAmount(servings),
      ingredients: ingredients.trim(),
      instructions: instructions.trim(),
      kcal,
      protein: parseAmount(macros.protein),
      carbs: parseAmount(macros.carbs),
      fat: parseAmount(macros.fat),
    };
    const issue = recipeError(food, qty);
    if (issue) return fail(issue);
    if (recipe) {
      if (!food.ingredients) return fail('Add ingredients and amounts for your recipe.');
      update((s) => ({ ...s, recipes: [food, ...s.recipes.filter((r) => r.id !== food.id)] }));
    } else {
      const existing = 'time' in item ? item : undefined;
      const entry: Meal = {
        ...food,
        portion: qty,
        meal,
        time: existing?.time ?? day,
        id: existing?.id ?? uid(),
      };
      update((s) => ({ ...s, meals: [entry, ...s.meals.filter((m) => m.id !== entry.id)] }));
    }
    close();
    notify(recipe ? 'Recipe saved.' : 'Meal saved.');
  }
  return (
    <>
      {!item.id && !recipe && (
        <Button label="Food search" icon={ArrowLeft} small variant="soft" onPress={back} />
      )}
      <Field
        label={recipe ? 'Recipe name' : 'Food name'}
        value={name}
        maxLength={120}
        onChangeText={setName}
      />
      {recipe ? (
        <>
          <Field
            label="Servings made"
            value={servings}
            onChangeText={setServings}
            keyboardType="decimal-pad"
          />
          <Field
            multiline
            label="Ingredients and amounts"
            value={ingredients}
            onChangeText={setIngredients}
            maxLength={4000}
          />
          <Field
            multiline
            label="Method"
            value={instructions}
            onChangeText={setInstructions}
            maxLength={4000}
          />
        </>
      ) : (
        <>
          {ingredients && <Txt color={t.muted}>{ingredients}</Txt>}
          <Row wrap gap={6}>
            {categories.map((c) => (
              <Chip key={c} label={c} selected={meal === c} onPress={() => setMeal(c)} />
            ))}
          </Row>
          <Field
            label="Servings eaten"
            value={portion}
            onChangeText={setPortion}
            keyboardType="decimal-pad"
          />
        </>
      )}
      <Heading
        title="Per serving"
        subtitle={
          recipe
            ? 'Enter values for one serving of the finished dish.'
            : 'Review or edit the amounts. Use 0 for any missing macro.'
        }
      />
      {(
        [
          ['kcal', 'protein'],
          ['carbs', 'fat'],
        ] as const
      ).map((keys) => (
        <Row key={keys[0]}>
          {keys.map((k) => (
            <View key={k} style={{ flex: 1 }}>
              <Field
                label={labels[k]}
                keyboardType="decimal-pad"
                value={macros[k]}
                maxLength={9}
                onChangeText={(v) => setMacros({ ...macros, [k]: v })}
              />
            </View>
          ))}
        </Row>
      ))}
      {!recipe && Number.isFinite(qty * kcal) && (
        <Txt weight={600}>Meal total · {number(qty * kcal)} kcal</Txt>
      )}
      {error && <Txt color={t.danger}>{error}</Txt>}
      <Button icon={Check} label={recipe ? 'Save recipe' : 'Save meal'} onPress={save} />
    </>
  );
}
function BarcodeLookup({ choose, manual }: { choose: (r: Recipe) => void; manual: () => void }) {
  const [code, setCode] = useState('');
  const [scanning, scan] = useState(false);
  const [permission, ask] = useCameraPermissions();
  const t = useTheme();
  const [error, fail] = useState('');
  function find(raw: string) {
    scan(false);
    setCode(raw);
    const item = lookup(raw);
    if (item) choose(item);
    else fail('No match in the offline catalog. Enter the values from the package.');
  }
  return (
    <>
      <Txt color={t.muted}>
        The offline catalog includes three packaged foods. Try 3017620422003 for a 15 g serving of
        hazelnut spread.
      </Txt>
      {scanning ? (
        <>
          <View style={{ height: 230, borderRadius: 16, overflow: 'hidden' }}>
            <CameraView
              style={{ flex: 1 }}
              barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
              onBarcodeScanned={(result) => find(result.data)}
              onMountError={() => {
                scan(false);
                fail('Camera unavailable. Enter the barcode below.');
              }}
            />
          </View>
          <Button label="Stop scanning" variant="soft" onPress={() => scan(false)} />
        </>
      ) : Platform.OS !== 'web' ? (
        <Button
          icon={Camera}
          label="Scan with camera"
          onPress={async () => {
            try {
              if (permission?.granted || (await ask()).granted) {
                fail('');
                scan(true);
              } else fail('Enable camera access in device settings or type the code.');
            } catch {
              fail('Camera unavailable. Enter the code manually.');
            }
          }}
        />
      ) : (
        <Txt>Camera scanning is available in the mobile app.</Txt>
      )}
      <Field
        label="Barcode number"
        keyboardType="number-pad"
        maxLength={20}
        value={code}
        onChangeText={setCode}
      />
      {error && <Txt color={t.danger}>{error}</Txt>}
      <Button label="Look up product" disabled={!code.trim()} onPress={() => find(code)} />
      <Button label="Enter manually" variant="soft" onPress={manual} />
    </>
  );
}
function AddFood({
  initial,
  food,
  day,
  close,
}: {
  initial: Mode;
  food: Recipe | Meal;
  day: number;
  close: () => void;
}) {
  const [mode, setMode] = useState<Mode>(initial);
  const t = useTheme();
  const [selected, set] = useState<Recipe | Meal>(food);
  const { state } = useApp();
  const [search, query] = useState('');
  const [examples, suggest] = useState<Recipe[]>([]);
  const [error, fail] = useState('');
  const library = [
    ...state.recipes,
    ...foods.filter((r) => !state.recipes.some((saved) => saved.name === r.name)),
  ];
  const matches = library.filter((r) => r.name.toLowerCase().includes(search.trim().toLowerCase()));
  const choose = (r: Recipe) => {
    set(r);
    setMode('meal');
  };
  async function pick() {
    try {
      const r = await launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
      if (!r.canceled) suggest(mockFoodPhoto.suggest(r.assets[0].uri));
    } catch (e) {
      fail(problem(e));
    }
  }
  function results(list: Recipe[]) {
    return list.map((r) => (
      <Tap label={'Choose ' + r.name} key={r.id} onPress={() => choose(r)}>
        <Row style={{ backgroundColor: t.soft, borderRadius: 14, padding: 14 }}>
          <Stack style={{ flex: 1 }} gap={3}>
            <Txt weight={600}>{r.name}</Txt>
            <Txt color={t.muted} size={12}>
              {r.kcal} kcal · {r.protein}g protein
            </Txt>
          </Stack>
          <Plus size={18} color={t.ink} />
        </Row>
      </Tap>
    ));
  }
  return (
    <Sheet
      title={
        {
          meal: 'Meal details',
          recipe: selected.id ? 'Edit recipe' : 'New recipe',
          find: 'Log a meal',
          barcode: 'Barcode lookup',
          photo: 'Photo suggestions',
        }[mode]
      }
      visible
      onClose={close}
    >
      {mode === 'find' ? (
        <>
          <Field
            label="Search foods and recipes"
            placeholder="Try oats, rice or tofu"
            value={search}
            onChangeText={query}
          />
          <Row wrap gap={7}>
            <Button
              small
              variant="soft"
              icon={Barcode}
              label="Barcode"
              onPress={() => setMode('barcode')}
            />
            <Button
              small
              variant="soft"
              icon={Camera}
              label="Photo"
              onPress={() => setMode('photo')}
            />
            <Button
              small
              variant="soft"
              icon={Plus}
              label="Manual"
              onPress={() => choose({ ...blank, name: search })}
            />
          </Row>
          <Txt color={t.muted} size={13}>
            {matches.length
              ? 'Estimates per serving. Check the portion before saving.'
              : 'No results. Add a food manually using your own amounts.'}
          </Txt>
          {results(matches)}
        </>
      ) : mode === 'photo' ? (
        <>
          <Heading
            title="Food photo demo"
            subtitle="This simulation shows the same three example foods for any photo. It does not analyze or upload your image. Check the food, portion and nutrition before logging."
          />
          <Button label="Choose a food photo" icon={Camera} onPress={pick} />
          {error && <Txt color={t.danger}>{error}</Txt>}
          {results(examples)}
          <Button variant="soft" label="Back to foods" onPress={() => setMode('find')} />
        </>
      ) : mode === 'barcode' ? (
        <BarcodeLookup choose={choose} manual={() => choose(blank)} />
      ) : (
        <FoodForm
          item={selected}
          mode={mode}
          day={day}
          close={close}
          back={() => setMode('find')}
        />
      )}
    </Sheet>
  );
}

export function Nutrition() {
  const t = useTheme();
  const wide = useWide();
  const { state, update, go, intent, clearIntent, notify } = useApp();
  const [offset, change] = useState(0);
  const [editor, edit] = useState<{ mode: Mode; food: Recipe | Meal } | null>(null);
  const [item, select] = useState<Recipe | Meal | null>(null);
  const [remove, confirm] = useState(false);
  const day = offsetDay(Date.now(), offset);
  const data = totals(state.meals, day);
  const target = state.profile.calories;
  const meals = state.meals.filter((m) => sameDay(m.time, day));
  const log = () => edit({ mode: 'find', food: blank });
  useEffect(() => {
    if (intent === 'log') {
      change(0);
      log();
      clearIntent();
    }
    if (intent?.startsWith('recipe:')) {
      select(state.recipes.find((r) => r.id === intent.slice(7)) ?? null);
      clearIntent();
    }
  }, [intent, clearIntent, state.recipes]);
  const isMeal = item && 'meal' in item;
  const close = () => {
    select(null);
    confirm(false);
  };
  function row(r: Recipe | Meal) {
    const p = 'portion' in r ? r.portion : 1;
    return (
      <Tap key={r.id} label={'Open ' + r.name} onPress={() => select(r)}>
        <Row style={{ paddingVertical: 5 }}>
          <View style={{ padding: 11, borderRadius: 14, backgroundColor: t.soft }}>
            {'meal' in r ? (
              <Utensils size={19} color={t.orange} />
            ) : (
              <BookOpen size={19} color={t.accent} />
            )}
          </View>
          <Stack gap={3} style={{ flex: 1 }}>
            <Txt weight={600}>{r.name}</Txt>
            <Txt size={12} color={t.muted}>
              {'meal' in r
                ? r.meal + ' · ' + p + ' serving' + (p === 1 ? '' : 's')
                : r.servings + ' serving' + (r.servings === 1 ? '' : 's') + ' per batch'}
            </Txt>
          </Stack>
          <Txt size={13} weight={600}>
            {number(r.kcal * p)} kcal
          </Txt>
          <ChevronRight size={16} color={t.muted} />
        </Row>
      </Tap>
    );
  }
  return (
    <>
      <Row wrap style={{ justifyContent: 'space-between' }}>
        <Row>
          <IconButton
            label="Previous day"
            icon={ChevronLeft}
            onPress={() => change((i) => i - 1)}
          />
          <Tap label="Return to today" onPress={() => change(0)}>
            <Txt weight={600}>
              {!offset
                ? 'Today'
                : new Date(day).toLocaleDateString('en-US', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
            </Txt>
          </Tap>
          <IconButton
            label="Next day"
            icon={ChevronRight}
            disabled={!offset}
            onPress={() => change((i) => i + 1)}
          />
        </Row>
        <Button label="Log meal" icon={Plus} onPress={log} />
      </Row>
      <Card gap={17}>
        <Row gap={7}>
          <Flame size={23} color={t.orange} />
          <Txt weight={700} size={25}>
            {number(data.kcal).toLocaleString('en-US')}
          </Txt>
          <Txt color={t.muted}>/ {target.toLocaleString('en-US')} kcal</Txt>
        </Row>
        <View style={{ height: 12, backgroundColor: t.soft, borderRadius: 8 }}>
          <View
            style={{
              width: (Math.min(100, (data.kcal / target) * 100) + '%') as `${number}%`,
              height: 12,
              borderRadius: 8,
              backgroundColor: t.orange,
            }}
          />
        </View>
        <Row style={{ justifyContent: 'space-between' }}>
          {(['protein', 'carbs', 'fat'] as const).map((k) => (
            <Stack key={k} gap={4} style={{ flex: 1 }}>
              <Txt color={t.muted}>{labels[k].split(' ')[0]}</Txt>
              <Txt size={20} weight={700}>
                {data[k]} g
              </Txt>
            </Stack>
          ))}
        </Row>
      </Card>
      <Stack
        gap={18}
        style={{
          flexDirection: wide ? 'row' : 'column',
          alignItems: wide ? 'flex-start' : 'stretch',
        }}
      >
        <Card style={wide ? { flex: 1 } : undefined}>
          <Heading
            title="Meal log"
            subtitle={
              meals.length ? 'Tap a meal to edit or share it.' : 'Log your first meal for this day.'
            }
          />
          {meals.map(row)}
          <Row wrap>
            <Button
              label="Barcode"
              icon={Barcode}
              small
              variant="outline"
              onPress={() => edit({ mode: 'barcode', food: blank })}
            />
            <Button
              label="Food photo"
              icon={Camera}
              small
              variant="outline"
              onPress={() => edit({ mode: 'photo', food: blank })}
            />
          </Row>
        </Card>
        <Card style={wide ? { flex: 1 } : undefined}>
          <Heading title="My recipes" subtitle="Nutrition per serving." />
          {state.recipes.map(row)}
          <Button
            label="Create recipe"
            icon={Plus}
            variant="soft"
            onPress={() => edit({ mode: 'recipe', food: blank })}
          />
        </Card>
      </Stack>
      {editor && (
        <AddFood initial={editor.mode} food={editor.food} day={day} close={() => edit(null)} />
      )}
      {item && (
        <Sheet title={item.name} visible onClose={close}>
          <Txt weight={600}>
            {item.kcal} kcal · {item.protein}g protein · {item.carbs}g carbs · {item.fat}g fat per
            serving
          </Txt>
          {item.ingredients && <Heading title="Ingredients" subtitle={item.ingredients} />}
          {item.instructions && <Heading title="Method" subtitle={item.instructions} />}
          {!isMeal && (
            <Button
              label="Log a serving"
              icon={Plus}
              variant="lime"
              onPress={() => {
                edit({ mode: 'meal', food: item });
                close();
              }}
            />
          )}
          <Button
            label={isMeal ? 'Edit meal' : 'Edit recipe'}
            onPress={() => {
              edit({ mode: isMeal ? 'meal' : 'recipe', food: item });
              close();
            }}
          />
          <Button
            label={isMeal ? 'Share meal' : 'Share recipe'}
            icon={Share2}
            variant="soft"
            onPress={() => {
              close();
              go('social', 'share:' + (isMeal ? 'meal:' : 'recipe:') + item.id);
            }}
          />
          <Button
            label={remove ? 'Confirm delete' : 'Delete'}
            icon={Trash2}
            variant={remove ? 'danger' : 'outline'}
            onPress={() => {
              if (!remove) {
                confirm(true);
                return;
              }
              update((s) =>
                isMeal
                  ? { ...s, meals: s.meals.filter((m) => m.id !== item.id) }
                  : { ...s, recipes: s.recipes.filter((r) => r.id !== item.id) },
              );
              close();
              notify(isMeal ? 'Meal deleted.' : 'Recipe deleted.');
            }}
          />
        </Sheet>
      )}
    </>
  );
}
