// Owns all Study Timer state, API calls, countdown logic, and handlers, and renders Setup, Active Quest, or Quest Complete.
import React, { useEffect, useState } from 'react';
import './studyTimer.css';
import { useAuth } from '../../context/AuthContext';
import {
  DAILY_QUEST_LIMIT,
  DEFAULT_MINUTES,
  MAX_MINUTES,
  MIN_MINUTES,
  STEP_MINUTES,
} from './constants';
import {
  abandonQuestSession,
  completeQuestSession,
  createSubject,
  fetchSubjects,
  fetchTodayProgress,
  removeSubject,
  renameSubject,
  startQuestSession,
} from './api/studyApi';
import { BOOST_PERCENT } from '../../api/breweryApi';
import Header from './Header/Header';
import MainContent from './MainContent/MainContent';
import QuestLength from './QuestControl/QuestLength/QuestLength';
import BeginQuest from './QuestControl/BeginQuest/BeginQuest';
import Progress from './QuestControl/DailyProgress/Progress';
import ActiveQuest from './ActiveQuest/ActiveQuest';
import QuestComplete from './QuestComplete/QuestComplete';

export default function StudyTimerPage() {
  const { updateMaterials } = useAuth(); // keeps the header's knowledge in step with this page
  // Screen state: "setup" | "active" | "complete"
  const [screen, setScreen] = useState('setup');

  // Subject management state (loaded from the backend)
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [subjectError, setSubjectError] = useState('');

  // Quest configuration, active session, and progress state
  const [minutes, setMinutes] = useState(DEFAULT_MINUTES);
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_MINUTES * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [questError, setQuestError] = useState('');
  const [completedToday, setCompletedToday] = useState(0);
  const [dailyLimit, setDailyLimit] = useState(DAILY_QUEST_LIMIT);
  const [knowledge, setKnowledge] = useState(0);
  const [streak] = useState(0);
  const [earnedKnowledge, setEarnedKnowledge] = useState(0);
  const [boostActive, setBoostActive] = useState(false); // a Brewery tonic is waiting for the next quest
  const [boostBonus, setBoostBonus] = useState(0); // knowledge the tonic added to the quest just finished
  const [isBusy, setIsBusy] = useState(false);

  const selectedSubject = subjects.find((s) => s.id === selectedSubjectId) || null;

  // Load saved subjects, daily quest count, and Knowledge balance when the page opens.
  useEffect(() => {
    let ignore = false;

    async function loadInitialData() {
      setIsBusy(true);
      try {
        const [loadedSubjects, today] = await Promise.all([
          fetchSubjects(),
          fetchTodayProgress(),
        ]);
        if (ignore) return;
        setSubjects(loadedSubjects);
        setCompletedToday(today.completedToday ?? 0);
        setDailyLimit(today.dailyLimit ?? DAILY_QUEST_LIMIT);
        setKnowledge(today.knowledgeBalance ?? 0);
        setBoostActive(Boolean(today.boostActive));
        if (today.knowledgeBalance !== undefined) updateMaterials({ knowledge: today.knowledgeBalance });
        setSubjectError('');
      } catch (err) {
        if (!ignore) {
          setSubjectError(err.message || 'Could not load your Study Timer data.');
        }
      } finally {
        if (!ignore) {
          setIsBusy(false);
        }
      }
    }

    loadInitialData();
    return () => {
      ignore = true;
    };
  }, []);

  // Countdown tick while a quest is active and not paused.
  useEffect(() => {
    if (screen !== 'active' || !isRunning) return undefined;

    const timerId = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    return () => clearInterval(timerId);
  }, [screen, isRunning]);

  // When the countdown reaches 0, ask the server to verify elapsed time and award Knowledge.
  useEffect(() => {
    if (screen !== 'active' || secondsLeft !== 0 || !activeSessionId) return undefined;

    let ignore = false;
    let retryTimer = null;

    async function finishQuest(attempt = 0) {
      setIsRunning(false);
      setIsBusy(true);
      try {
        const result = await completeQuestSession(activeSessionId);
        if (ignore) return;
        setEarnedKnowledge(result.session?.knowledgeEarned ?? minutes);
        setKnowledge(result.knowledgeBalance ?? knowledge);
        if (result.knowledgeBalance !== undefined) updateMaterials({ knowledge: result.knowledgeBalance });
        setBoostBonus(result.boostBonus ?? 0);
        if (result.boostApplied) setBoostActive(false);
        setActiveSessionId(null);
        setQuestError('');
        setIsBusy(false);
        setScreen('complete');
      } catch (err) {
        if (ignore) return;
        // Browser setInterval can finish a fraction of a second before the server clock; retry briefly.
        const isClockSkew = err.message && err.message.includes('not finished yet');
        if (isClockSkew && attempt < 3) {
          retryTimer = setTimeout(() => finishQuest(attempt + 1), 1200);
          return;
        }
        setQuestError(err.message || 'Could not complete the quest.');
        setIsBusy(false);
      }
    }

    finishQuest();
    return () => {
      ignore = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [screen, secondsLeft, activeSessionId, minutes, knowledge, updateMaterials]);

  async function handleAddSubject(rawName) {
    const trimmed = rawName.trim();
    if (!trimmed) {
      setSubjectError('Please enter a subject name.');
      return false;
    }
    const duplicate = subjects.some((s) => s.name.toLowerCase() === trimmed.toLowerCase());
    if (duplicate) {
      setSubjectError('That subject already exists.');
      return false;
    }

    setIsBusy(true);
    try {
      const newSubject = await createSubject(trimmed);
      setSubjects((prev) => [...prev, newSubject]);
      setSelectedSubjectId(newSubject.id);
      setSubjectError('');
      setQuestError('');
      return true;
    } catch (err) {
      setSubjectError(err.message || 'Could not add subject.');
      return false;
    } finally {
      setIsBusy(false);
    }
  }

  function handleSelectSubject(subjectId) {
    setSelectedSubjectId((prev) => (prev === subjectId ? null : subjectId));
    setSubjectError('');
    setQuestError('');
  }

  function handleEditSubject(subjectId) {
    setEditingId(subjectId);
    setSubjectError('');
  }

  async function handleSaveSubject(subjectId, rawName) {
    const trimmed = rawName.trim();
    if (!trimmed) {
      setSubjectError('Subject name cannot be blank.');
      return;
    }
    const duplicate = subjects.some(
      (s) => s.id !== subjectId && s.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setSubjectError('Another subject already has that name.');
      return;
    }

    setIsBusy(true);
    try {
      const updated = await renameSubject(subjectId, trimmed);
      setSubjects((prev) => prev.map((s) => (s.id === subjectId ? updated : s)));
      setEditingId(null);
      setSubjectError('');
    } catch (err) {
      setSubjectError(err.message || 'Could not rename subject.');
    } finally {
      setIsBusy(false);
    }
  }

  function handleCancelEdit() {
    setEditingId(null);
    setSubjectError('');
  }

  async function handleDeleteSubject(subjectId) {
    setIsBusy(true);
    try {
      await removeSubject(subjectId);
      setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
      if (selectedSubjectId === subjectId) setSelectedSubjectId(null);
      if (editingId === subjectId) setEditingId(null);
      setSubjectError('');
    } catch (err) {
      setSubjectError(err.message || 'Could not delete subject.');
    } finally {
      setIsBusy(false);
    }
  }

  function handleDecreaseMinutes() {
    setMinutes((prev) => Math.max(MIN_MINUTES, prev - STEP_MINUTES));
  }

  function handleIncreaseMinutes() {
    setMinutes((prev) => Math.min(MAX_MINUTES, prev + STEP_MINUTES));
  }

  async function handleBeginQuest() {
    if (!selectedSubject) {
      setQuestError('Pick a subject first.');
      return;
    }
    if (completedToday >= dailyLimit) {
      setQuestError(`Daily quest limit reached (${dailyLimit} per day).`);
      return;
    }

    setIsBusy(true);
    try {
      const durationSeconds = minutes * 60;
      const session = await startQuestSession(selectedSubject.name, durationSeconds);
      setActiveSessionId(session.sessionId);
      setQuestError('');
      setSecondsLeft(durationSeconds);
      setIsRunning(true);
      setScreen('active');
    } catch (err) {
      setQuestError(err.message || 'Could not start study quest.');
    } finally {
      setIsBusy(false);
    }
  }

  function handleTogglePause() {
    setIsRunning((prev) => !prev);
  }

  async function handleGiveUp() {
    setIsRunning(false);
    if (activeSessionId) {
      setIsBusy(true);
      try {
        await abandonQuestSession(activeSessionId);
      } catch (err) {
        setQuestError(err.message || 'Could not abandon quest.');
        setIsBusy(false);
        return;
      } finally {
        setIsBusy(false);
      }
    }
    setActiveSessionId(null);
    setEarnedKnowledge(0);
    setScreen('setup');
  }

  async function handleClaimReward() {
    setEarnedKnowledge(0);
    setBoostBonus(0);
    setScreen('setup');
    try {
      const today = await fetchTodayProgress();
      setCompletedToday(today.completedToday ?? 0);
      setDailyLimit(today.dailyLimit ?? DAILY_QUEST_LIMIT);
      setKnowledge(today.knowledgeBalance ?? knowledge);
      setBoostActive(Boolean(today.boostActive));
    } catch {
      setCompletedToday((prev) => prev + 1);
    }
  }

  return (
    <div className="study-timer">
      <Header knowledge={knowledge} streak={streak} />

      {screen === 'setup' && (
        <main className="st-workspace">
          <MainContent
            subjects={subjects}
            selectedSubjectId={selectedSubjectId}
            editingId={editingId}
            errorMessage={subjectError}
            onAdd={handleAddSubject}
            onSelect={handleSelectSubject}
            onEdit={handleEditSubject}
            onSave={handleSaveSubject}
            onCancel={handleCancelEdit}
            onDelete={handleDeleteSubject}
            disabled={isBusy}
          />

          <section className="st-quest-controls" aria-label="Quest controls">
            <QuestLength
              minutes={minutes}
              onDecrease={handleDecreaseMinutes}
              onIncrease={handleIncreaseMinutes}
              disabled={isBusy}
            />
            {boostActive && (
              <p className="st-boost" role="status">
                Tonic ready: +{BOOST_PERCENT}% knowledge on your next completed quest.
              </p>
            )}
            <BeginQuest onBegin={handleBeginQuest} questError={questError} disabled={isBusy} />
            <Progress completedToday={completedToday} dailyLimit={dailyLimit} />
          </section>
        </main>
      )}

      {screen === 'active' && (
        <main className="st-workspace">
          <ActiveQuest
            subjectName={selectedSubject ? selectedSubject.name : 'Study Quest'}
            secondsLeft={secondsLeft}
            isRunning={isRunning}
            onTogglePause={handleTogglePause}
            onGiveUp={handleGiveUp}
            disabled={isBusy}
          />
          {questError && (
            <p className="st-error" role="alert">
              {questError}
            </p>
          )}
        </main>
      )}

      {screen === 'complete' && (
        <main className="st-workspace">
          <QuestComplete
            subjectName={selectedSubject ? selectedSubject.name : 'Study Quest'}
            earnedKnowledge={earnedKnowledge}
            boostBonus={boostBonus}
            onClaimReward={handleClaimReward}
          />
        </main>
      )}
    </div>
  );
}
