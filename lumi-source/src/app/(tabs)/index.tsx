import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button, tapFeedback } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon, IconCircle, MoodIcon } from '@/components/Icon';
import { CrewCard } from '@/components/CrewCard';
import { Pill, ProgressBar, Row, Section } from '@/components/Layout';
import { MoodPicker } from '@/components/MoodPicker';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { checkBadges } from '@/features/badges';
import { formatMinutes } from '@/features/celebrations';
import { careDays, plantStage } from '@/features/care';
import { crewStatus } from '@/features/crew';
import { featuredTools, TOOLS } from '@/features/personalise';
import { greetingKey, nextWindow, useLastDays } from '@/features/selectors';
import { currentStreakLength, isLoggedToday } from '@/features/streaks';
import { personalisedQuotes } from '@/features/sync';
import { useContent, useT } from '@/i18n';
import { shouldOfferLowMoodSupport } from '@/safety/detect';
import { dayOf, useBody } from '@/store/body';
import { useCrew } from '@/store/crew';
import { useHabits } from '@/store/habits';
import { useProgress } from '@/store/progress';
import { useSettings } from '@/store/settings';
import { useWellbeing } from '@/store/wellbeing';
import { TOUCH, useTheme } from '@/theme';
import { pickDaily, shuffle } from '@/utils/misc';
import { dateKey, formatClock, formatDate, formatTime } from '@/utils/time';


export default function Today() {
  const { t } = useT();
  const content = useContent();
  const { colors } = useTheme();
  const settings = useSettings();
  const moods = useWellbeing((s) => s.moods);
  const windows = useHabits((s) => s.windows);
  const activeFocus = useHabits((s) => s.activeFocus);
  const activeGaming = useHabits((s) => s.activeGaming);
  const streaks = useProgress((s) => s.streaks);
  const logStreak = useProgress((s) => s.logStreak);
  const { days, source } = useLastDays(2);
  const bodyDays = useBody((s) => s.days);
  const bodyTargets = useBody((s) => s.targets);
  const addBody = useBody((s) => s.add);
  const crews = useCrew((s) => s.crews);
  const bodyToday = dayOf(bodyDays);
  const activeCrew = crews.find((c) => !c.archived && crewStatus(c) === 'active');
  const [quoteOffset, setQuoteOffset] = useState(0);
  const [swapSeed, setSwapSeed] = useState(0);

  const today = dateKey();
  const todayMoods = moods.filter((m) => dateKey(m.at) === today && m.context === 'general');
  const lastMood = todayMoods[todayMoods.length - 1];
  const goals = settings.goals;
  const quotes = useMemo(() => (goals ? personalisedQuotes() : []), [goals]);
  const quote = quotes.length ? (quoteOffset === 0 ? pickDaily(quotes, today) : quotes[(quoteOffset + quotes.length) % quotes.length]) : undefined;
  const swap = useMemo(() => {
    const pool = shuffle(content.swaps);
    return pool[swapSeed % pool.length];
  }, [content.swaps, swapSeed]);
  const next = nextWindow(windows);
  const tools = featuredTools(settings.concerns);
  const offerSupport = shouldOfferLowMoodSupport(moods, settings.lowMoodSupportShownAt);
  const activeStreak = streaks.filter((s) => s.active).sort((a, b) => currentStreakLength(b) - currentStreakLength(a))[0];
  const todayMinutes = days[1]?.minutes ?? null;
  const yesterdayMinutes = days[0]?.minutes ?? null;
  const nudge = pickDaily(content.nudges, `${today}-nudge`);
  const name = settings.nickname.trim();
  const careSet = careDays();
  const care = careSet.size;
  const careToday = careSet.has(today);
  const plant = plantStage(care);
  const suggestion = pickSuggestion({
    checkedIn: !!lastMood,
    lowMood: !!lastMood && lastMood.score <= 2,
    eyeBreaks: bodyToday.eye,
    stretches: bodyToday.stretch,
    hour: new Date().getHours(),
  });

  return (
    <Screen
      large
      title={name ? t(`today.greeting.${greetingKey()}Name`, { name }) : t(`today.greeting.${greetingKey()}`)}
      subtitle={formatDate(new Date(), { weekday: 'long', day: 'numeric', month: 'long' })}
      testID="screen-today"
    >
      {/* Discoverability: the three things people come here for, big and labelled, never hidden in a menu. */}
      <View style={{ gap: 12, marginBottom: 20 }} accessibilityLabel={t('today.quickTitle')}>
        {MAIN_ACTIONS.map((a) => (
          <MainAction key={a.id} icon={a.icon} tone={a.tone} label={t(a.label)} hint={t(a.hint)} onPress={() => router.push(a.route as never)} testID={`quick-${a.id}`} />
        ))}
      </View>

      {/* Feedback + gentle gamification: the plant only grows. */}
      <Card tone="success" style={{ marginBottom: 12 }} onPress={() => router.push('/me/streaks')} testID="card-plant">
        <Row>
          <View style={{ width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface }}>
            <MoodIcon name={plant.icon} size={36} color={colors.success} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="bodyStrong" color="onSuccessSoft">
              {t('today.plantTitle', { stage: t(`today.plant.${plant.key}`) })}
            </Text>
            <Text variant="small" color="onSuccessSoft">
              {careToday ? t('today.plantGrew', { count: care }) : t('today.plantWaiting', { count: care })}
            </Text>
            {plant.next !== null ? (
              <View style={{ marginTop: 8 }}>
                <ProgressBar value={care} max={plant.next} height={8} color={colors.success} label={t('today.plantProgress')} />
              </View>
            ) : null}
          </View>
        </Row>
      </Card>

      {/* Discoverability: one clear suggestion, so there is never a blank "what now?". */}
      <Card onPress={() => router.push(suggestion.route as never)} style={{ marginBottom: 20 }} testID="card-suggestion">
        <Row>
          <IconCircle name={suggestion.icon} />
          <View style={{ flex: 1 }}>
            <Text variant="caption" color="textMuted">
              {t('today.suggestionLabel')}
            </Text>
            <Text variant="bodyStrong">{t(suggestion.label)}</Text>
          </View>
          <Icon name="chevron-forward" color={colors.textMuted} />
        </Row>
      </Card>

      {activeFocus || activeGaming ? (
        <Card tone="warning" style={{ marginBottom: 16 }} onPress={() => router.push(activeFocus ? '/habits/focus' : '/habits/gaming')}>
          <Row>
            <IconCircle name={activeFocus ? 'flash' : 'game-controller'} tone="warning" />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" color="onWarningSoft">
                {activeFocus ? t('today.focusRunning') : t('today.gamingRunning')}
              </Text>
              <Text variant="small" color="onWarningSoft">
                {t('today.endsAt', { time: formatTime((activeFocus ?? activeGaming)!.endsAt) })}
              </Text>
            </View>
            <Icon name="chevron-forward" color={colors.onWarningSoft} />
          </Row>
        </Card>
      ) : null}

      {offerSupport ? (
        <Card tone="accent" style={{ marginBottom: 16 }}>
          <Text variant="bodyStrong" color="onAccentSoft">
            {t('today.supportTitle')}
          </Text>
          <Text variant="small" color="onAccentSoft" style={{ marginVertical: 8 }}>
            {t('today.supportBody')}
          </Text>
          <Row wrap>
            <Button label={t('today.supportOptions')} variant="accent" small onPress={() => router.push('/help')} />
            <Button label={t('common.notNow')} variant="ghost" small onPress={() => settings.update({ lowMoodSupportShownAt: Date.now() })} />
          </Row>
        </Card>
      ) : null}

      <Section title={t('today.checkinTitle')}>
        {lastMood ? (
          <Card onPress={() => router.push('/mind/mood')} accessibilityHint={t('today.checkinAgain')}>
            <Row>
              <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: colors.mood[lastMood.score - 1] }} />
              <Text variant="bodyStrong" style={{ flex: 1 }}>
                {t('today.checkedIn', { mood: content.moodLevels[lastMood.score - 1].label })}
              </Text>
              <Text variant="small" color="primary">
                {t('today.checkinAgain')}
              </Text>
            </Row>
          </Card>
        ) : (
          <Card>
            <Text variant="body" style={{ marginBottom: 12 }}>
              {t('today.howAreYou')}
            </Text>
            <MoodPicker value={null} onChange={(score) => router.push({ pathname: '/mind/mood', params: { score: String(score) } })} />
          </Card>
        )}
      </Section>

      {quote ? (
        <Card tone="glass" style={{ marginBottom: 24 }} accessibilityLabel={`${t('today.quoteLabel')}: ${quote}`}>
          <Row style={{ alignItems: 'flex-start' }}>
            <Icon name="sparkles" color={colors.primary} />
            <Text variant="heading" style={{ flex: 1 }}>
              {quote}
            </Text>
          </Row>
          <Button label={t('today.anotherQuote')} variant="ghost" small icon="refresh" onPress={() => setQuoteOffset((o) => o + 1)} style={{ alignSelf: 'flex-end', marginTop: 6 }} />
        </Card>
      ) : null}

      <Section title={t('today.bodyTitle')} action={<Button label={t('common.details')} variant="ghost" small onPress={() => router.push('/body')} />}>
        <Card onPress={() => router.push('/body')} testID="card-body">
          <Row>
            <View style={{ flex: 1, gap: 8 }}>
              {(['water', 'move', 'eye'] as const).map((m) => (
                <View key={m} style={{ gap: 4 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Text variant="small">{t(`body.metric.${m}`)}</Text>
                    <Text variant="caption" color="textMuted">
                      {bodyToday[m]}/{bodyTargets[m]}
                    </Text>
                  </Row>
                  <ProgressBar value={bodyToday[m]} max={bodyTargets[m]} height={8} color={bodyToday[m] >= bodyTargets[m] ? colors.success : undefined} label={t(`body.metric.${m}`)} />
                </View>
              ))}
            </View>
            <View style={{ gap: 8 }}>
              <Button label="" icon="water" small variant="soft" accessibilityLabel={t('today.addWater')} onPress={() => {
                addBody('water', 1);
                checkBadges();
              }} testID="today-water" />
              <Button label="" icon="eye" small variant="soft" accessibilityLabel={t('body.eyeBreakShort')} onPress={() => router.push('/body/eye-break')} />
            </View>
          </Row>
        </Card>
      </Section>

      {activeCrew ? (
        <Section title={t('today.crewTitle')}>
          <CrewCard crew={activeCrew} />
        </Section>
      ) : null}

      <Section title={t('today.screenTitle')} action={<Button label={t('common.details')} variant="ghost" small onPress={() => router.push('/habits/usage')} />}>
        <Card onPress={() => router.push(todayMinutes === null && source !== 'device' ? '/habits/checkin' : '/habits/usage')}>
          {todayMinutes !== null ? (
            <Row>
              <View style={{ flex: 1 }}>
                <Text variant="caption" color="textMuted">
                  {source === 'self' ? t('today.screenSelf') : t('today.screenSoFar')}
                </Text>
                <Text variant="title">{formatMinutes(todayMinutes)}</Text>
                {yesterdayMinutes !== null ? (
                  <Text variant="small" color="textMuted">
                    {t('today.yesterday', { time: formatMinutes(yesterdayMinutes) })}
                  </Text>
                ) : null}
              </View>
              <IconCircle name="hourglass-outline" />
            </Row>
          ) : (
            <Row>
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{t('today.screenEmptyTitle')}</Text>
                <Text variant="small" color="textMuted">
                  {t('today.screenEmptyBody')}
                </Text>
              </View>
              <Icon name="chevron-forward" color={colors.textMuted} />
            </Row>
          )}
        </Card>
        {next ? (
          <Card tone="alt" onPress={() => router.push('/habits/schedules')}>
            <Row>
              <IconCircle name={content.windowKinds.find((k) => k.id === next.window.kind)?.icon ?? 'time-outline'} tone={next.active ? 'success' : 'neutral'} size={40} />
              <Text variant="small" style={{ flex: 1 }}>
                {next.active
                  ? t('today.windowActive', { label: next.window.label, end: formatClock(next.window.end) })
                  : t('today.windowNext', {
                      label: next.window.label,
                      day: next.startsAt.toDateString() === new Date().toDateString() ? t('today.todayWord') : formatDate(next.startsAt, { weekday: 'long' }),
                      time: formatClock(next.window.start),
                    })}
              </Text>
            </Row>
          </Card>
        ) : null}
      </Section>

      {activeStreak ? (
        <Section title={t('today.streakTitle')}>
          <Card>
            <Row>
              <IconCircle name="flame-outline" tone="accent" />
              <View style={{ flex: 1 }}>
                <Text variant="bodyStrong">{activeStreak.target.label}</Text>
                <Text variant="small" color="textMuted">
                  {t('streaks.days', { count: currentStreakLength(activeStreak) })}
                </Text>
              </View>
            </Row>
            {activeStreak.target.kind === 'custom' && !isLoggedToday(activeStreak) ? (
              <Row style={{ marginTop: 12 }} wrap>
                <Button label={t('streaks.keptIt')} small icon="checkmark" onPress={() => logStreak(activeStreak.id, true)} />
                <Button label={t('streaks.slipped')} small variant="secondary" onPress={() => {
                  logStreak(activeStreak.id, false);
                  router.push('/me/streaks');
                }} />
              </Row>
            ) : null}
          </Card>
        </Section>
      ) : null}

      <Section title={t('today.swapTitle')}>
        <Card tone="success">
          <Row>
            <IconCircle name="bulb-outline" tone="success" />
            <Text variant="bodyStrong" color="onSuccessSoft" style={{ flex: 1 }}>
              {swap?.text}
            </Text>
          </Row>
          <Row style={{ marginTop: 10, justifyContent: 'space-between' }}>
            <Pill label={t('swaps.minutes', { count: swap?.minutes ?? 2 })} tone="success" icon="time-outline" />
            <Button label={t('today.anotherIdea')} variant="ghost" small icon="shuffle" onPress={() => setSwapSeed((s) => s + 1)} />
          </Row>
        </Card>
      </Section>

      <Section title={t('today.forYou')}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {tools.map((id) => (
            <Card key={id} onPress={() => router.push(TOOLS[id].route)} style={{ flexBasis: '46%', flexGrow: 1 }} testID={`tool-${id}`}>
              <IconCircle name={TOOLS[id].icon} size={40} />
              <Text variant="bodyStrong" style={{ marginTop: 10 }}>
                {t(TOOLS[id].key)}
              </Text>
            </Card>
          ))}
        </View>
      </Section>

      {nudge ? (
        <Section title={t('today.connectTitle')}>
          <Card onPress={() => router.push('/connect/nudges')}>
            <Row>
              <IconCircle name="people-outline" tone="accent" />
              <Text variant="body" style={{ flex: 1 }}>
                {nudge.text}
              </Text>
            </Row>
          </Card>
        </Section>
      ) : null}
    </Screen>
  );
}

type Tone = 'primary' | 'success' | 'accent';

/** The home screen's three main actions (discoverability): large, labelled, coloured, each with a one-line hint. */
const MAIN_ACTIONS: { id: string; icon: string; tone: Tone; label: string; hint: string; route: string }[] = [
  { id: 'mood', icon: 'partly-sunny-outline', tone: 'primary', label: 'today.actionMood', hint: 'today.actionMoodHint', route: '/mind/mood' },
  { id: 'calm', icon: 'leaf-outline', tone: 'success', label: 'today.actionCalm', hint: 'today.actionCalmHint', route: '/mind/breathe' },
  { id: 'talk', icon: 'chatbubbles-outline', tone: 'accent', label: 'today.actionTalk', hint: 'today.actionTalkHint', route: '/connect' },
];

function MainAction({ icon, tone, label, hint, onPress, testID }: { icon: string; tone: Tone; label: string; hint: string; onPress: () => void; testID?: string }) {
  const { colors, radius, neu } = useTheme();
  const bg = { primary: colors.primarySoft, success: colors.successSoft, accent: colors.accentSoft }[tone];
  const fg = { primary: colors.onPrimarySoft, success: colors.onSuccessSoft, accent: colors.onAccentSoft }[tone];
  const strong = { primary: colors.primary, success: colors.success, accent: colors.accent }[tone];
  return (
    <Pressable
      testID={testID}
      onPress={() => {
        tapFeedback();
        onPress();
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        minHeight: TOUCH + 20,
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: radius.lg,
        backgroundColor: bg,
        boxShadow: pressed ? neu.insetSm : neu.raisedSm,
        transform: [{ scale: pressed ? 0.98 : 1 }],
      })}
    >
      <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: strong }}>
        <Icon name={icon} size={26} color={colors.surface} />
      </View>
      <View style={{ flex: 1 }}>
        <Text variant="heading" style={{ color: fg }}>
          {label}
        </Text>
        <Text variant="small" style={{ color: fg }}>
          {hint}
        </Text>
      </View>
      <Icon name="chevron-forward" color={fg} />
    </Pressable>
  );
}

/** One clear, context-aware suggestion for right now. */
function pickSuggestion(input: { checkedIn: boolean; lowMood: boolean; eyeBreaks: number; stretches: number; hour: number }) {
  // Checking in already has its own big button above, so the suggestion offers something else.
  if (input.lowMood || !input.checkedIn) return { icon: 'leaf-outline', label: 'today.suggest.breathe', route: '/mind/breathe' };
  if (input.hour >= 21 || input.hour < 5) return { icon: 'moon-outline', label: 'today.suggest.windDown', route: '/habits/bedtime' };
  if (input.eyeBreaks < 2) return { icon: 'eye-outline', label: 'today.suggest.eye', route: '/body/eye-break' };
  if (input.stretches === 0) return { icon: 'body-outline', label: 'today.suggest.stretch', route: '/body/stretch' };
  return { icon: 'book-outline', label: 'today.suggest.gratitude', route: '/mind/journal-entry?type=gratitude' };
}
