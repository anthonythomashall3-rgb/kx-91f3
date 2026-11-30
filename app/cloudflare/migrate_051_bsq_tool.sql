-- 30 Nov 2026: the exam tool the Sync read in an exam (its name, or what Honorlock / Proctorio wrote into its description).
-- The dashboard lists such an exam as "Uses <tool>" (as the Sync panel does), LOCKqz never takes it, and lets go of one it
-- held. NULL for every other exam.
ALTER TABLE bs_quizzes ADD COLUMN tool TEXT;
