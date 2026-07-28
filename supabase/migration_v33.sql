-- migration_v33: tighten RLS to validate the real trainer-student relationship
-- (profiles.trainer_id), not just "this row references me" / "I am a participant".
--
-- security-rls-review found 4 policies that checked "trainer_id = auth.uid()"
-- or "I am a participant" without cross-validating that the OTHER party
-- referenced in the row is genuinely linked via profiles.trainer_id. That let
-- an authenticated trainer/student write rows (measurements, video
-- corrections, messages, notifications) targeting a user outside their own
-- tenant relationship.

-- ── 1. body_measurements ────────────────────────────────────────────────────
-- Old: trainer could insert/update/delete rows for ANY student_id, as long as
-- trainer_id = auth.uid(). Now requires student_id to actually be their student.

DROP POLICY IF EXISTS "Trainer manages student measurements" ON public.body_measurements;

CREATE POLICY "body_measurements_trainer_all" ON public.body_measurements
  FOR ALL USING (
    trainer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = body_measurements.student_id AND p.trainer_id = auth.uid()
    )
  )
  WITH CHECK (
    trainer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = body_measurements.student_id AND p.trainer_id = auth.uid()
    )
  );

-- ── 2. video_corrections ────────────────────────────────────────────────────
-- Old: student could insert a row with ANY trainer_id (not their own trainer).
-- Old: trainer could manage rows for ANY student_id (not their own student).

DROP POLICY IF EXISTS "corrections_trainer_all" ON public.video_corrections;
DROP POLICY IF EXISTS "corrections_student" ON public.video_corrections;

CREATE POLICY "corrections_trainer_all" ON public.video_corrections
  FOR ALL USING (
    trainer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = video_corrections.student_id AND p.trainer_id = auth.uid()
    )
  )
  WITH CHECK (
    trainer_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = video_corrections.student_id AND p.trainer_id = auth.uid()
    )
  );

CREATE POLICY "corrections_student" ON public.video_corrections
  FOR ALL USING (
    student_id = auth.uid()
    AND trainer_id = public.my_trainer_id()
  )
  WITH CHECK (
    student_id = auth.uid()
    AND trainer_id = public.my_trainer_id()
  );

-- ── 3. messages ──────────────────────────────────────────────────────────────
-- Old: "messages_participants" (FOR ALL, no WITH CHECK) let anyone insert a
-- row with an arbitrary trainer_id/student_id pair as long as they matched
-- EITHER column, with no relationship check. The older v4 policies requiring
-- sender_id = auth.uid() still existed but were OR'd with this broader one
-- (Postgres combines multiple permissive policies with OR), so they never
-- actually restricted anything. Replaced with one policy per command that
-- always cross-checks the pair against profiles.trainer_id.

DROP POLICY IF EXISTS "messages_participants" ON public.messages;
DROP POLICY IF EXISTS "Chat participants can read messages" ON public.messages;
DROP POLICY IF EXISTS "Chat participants can insert messages" ON public.messages;
DROP POLICY IF EXISTS "Recipient can mark messages read" ON public.messages;

CREATE POLICY "messages_select" ON public.messages
  FOR SELECT USING (
    (trainer_id = auth.uid() OR student_id = auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = messages.student_id AND p.trainer_id = messages.trainer_id
    )
  );

CREATE POLICY "messages_insert" ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND (trainer_id = auth.uid() OR student_id = auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = messages.student_id AND p.trainer_id = messages.trainer_id
    )
  );

CREATE POLICY "messages_update" ON public.messages
  FOR UPDATE USING (
    (trainer_id = auth.uid() OR student_id = auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = messages.student_id AND p.trainer_id = messages.trainer_id
    )
  )
  WITH CHECK (
    (trainer_id = auth.uid() OR student_id = auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = messages.student_id AND p.trainer_id = messages.trainer_id
    )
  );

-- ── 4. notifications ─────────────────────────────────────────────────────────
-- Old: "notifications_trainer_insert" let ANY trainer insert a notification
-- for ANY user_id — being *a* trainer was sufficient, with no relationship
-- check at all. Now requires the target user_id to be the caller's own
-- student (trainer → student) or the caller's own trainer (student → trainer),
-- in addition to the pre-existing self-notify case.

DROP POLICY IF EXISTS "notifications_trainer_insert" ON public.notifications;

CREATE POLICY "notifications_trainer_insert" ON public.notifications
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    OR EXISTS ( -- I'm the trainer notifying my own student
      SELECT 1 FROM public.profiles p
      WHERE p.id = notifications.user_id AND p.trainer_id = auth.uid()
    )
    OR EXISTS ( -- I'm the student notifying my own trainer
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.trainer_id = notifications.user_id
    )
  );
