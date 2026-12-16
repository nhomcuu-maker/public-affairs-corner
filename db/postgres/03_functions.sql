-- ============================================================================
-- GocDanSinh - PostgreSQL Functions (equivalent to dbo.usp_* in SQL Server)
-- ============================================================================

CREATE OR REPLACE FUNCTION usp_approve_knowledge_version(
  p_version_id BIGINT,
  p_reviewer_user_id BIGINT,
  p_reason_note TEXT
) RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  v_status TEXT;
  v_creator BIGINT;
  v_submitter BIGINT;
  v_has_reviewer_role BOOLEAN;
  v_has_evidence BOOLEAN;
  v_has_invalid_evidence BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM user_role ur
    JOIN role r ON r.id = ur.role_id
    WHERE ur.user_id = p_reviewer_user_id
      AND r.role_code IN ('reviewer', 'admin')
  ) INTO v_has_reviewer_role;

  IF NOT v_has_reviewer_role THEN
    RAISE EXCEPTION 'Nguoi dung khong co quyen kiem duyet' USING ERRCODE = 'P0001';
  END IF;

  SELECT editorial_status, created_by
  INTO v_status, v_creator
  FROM knowledge_version
  WHERE id = p_version_id
  FOR UPDATE;

  IF v_status IS NULL OR v_status <> 'review' THEN
    RAISE EXCEPTION 'Chi phien ban dang o trang thai review moi duoc phe duyet' USING ERRCODE = 'P0001';
  END IF;

  SELECT actor_id INTO v_submitter
  FROM moderation_event
  WHERE version_id = p_version_id AND action = 'submit'
  ORDER BY occurred_at DESC, id DESC
  LIMIT 1;

  IF v_creator = p_reviewer_user_id OR v_submitter = p_reviewer_user_id THEN
    RAISE EXCEPTION 'Nguoi tao hoac gui duyet khong duoc tu phe duyet' USING ERRCODE = 'P0001';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM knowledge_version_source WHERE version_id = p_version_id
  ) INTO v_has_evidence;

  IF NOT v_has_evidence THEN
    RAISE EXCEPTION 'Thieu chung cu nguon dinh kem' USING ERRCODE = 'P0001';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM knowledge_version_source e
    LEFT JOIN LATERAL (
      SELECT sv.decision, sv.valid_until
      FROM source_verification sv
      WHERE sv.source_snapshot_id = e.snapshot_id
      ORDER BY sv.verified_at DESC, sv.id DESC
      LIMIT 1
    ) ver ON TRUE
    WHERE e.version_id = p_version_id
      AND (ver.decision IS NULL OR ver.decision <> 'accepted'
           OR (ver.valid_until IS NOT NULL AND ver.valid_until <= NOW()))
  ) INTO v_has_invalid_evidence;

  IF v_has_invalid_evidence THEN
    RAISE EXCEPTION 'Co chung cu chua duoc xac minh accepted hoac da het han' USING ERRCODE = 'P0001';
  END IF;

  UPDATE knowledge_version
  SET editorial_status = 'approved',
      approved_at = NOW(),
      approved_by = p_reviewer_user_id
  WHERE id = p_version_id AND editorial_status = 'review';

  INSERT INTO moderation_event (version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
  VALUES (p_version_id, p_reviewer_user_id, 'approve', 'review', 'approved', p_reason_note, NOW());
END;
$$;

CREATE OR REPLACE FUNCTION usp_publish_knowledge_version(
  p_version_id BIGINT,
  p_publisher_user_id BIGINT
) RETURNS VOID
LANGUAGE plpgsql
AS $$
DECLARE
  v_status TEXT;
  v_creator BIGINT;
  v_approver BIGINT;
  v_submitter BIGINT;
  v_effective_from DATE;
  v_has_publisher_role BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM user_role ur
    JOIN role r ON r.id = ur.role_id
    WHERE ur.user_id = p_publisher_user_id
      AND r.role_code IN ('publisher', 'admin')
  ) INTO v_has_publisher_role;

  IF NOT v_has_publisher_role THEN
    RAISE EXCEPTION 'Nguoi dung khong co quyen cong bo' USING ERRCODE = 'P0001';
  END IF;

  SELECT editorial_status, created_by, approved_by, effective_from
  INTO v_status, v_creator, v_approver, v_effective_from
  FROM knowledge_version
  WHERE id = p_version_id
  FOR UPDATE;

  IF v_status IS NULL OR v_status <> 'approved' THEN
    RAISE EXCEPTION 'Chi phien ban da approved moi duoc cong bo' USING ERRCODE = 'P0001';
  END IF;

  SELECT actor_id INTO v_submitter
  FROM moderation_event
  WHERE version_id = p_version_id AND action = 'submit'
  ORDER BY occurred_at DESC, id DESC
  LIMIT 1;

  IF v_creator = p_publisher_user_id OR v_approver = p_publisher_user_id OR v_submitter = p_publisher_user_id THEN
    RAISE EXCEPTION 'Nguoi cong bo phai doc lap voi nguoi tao, gui duyet va phe duyet' USING ERRCODE = 'P0001';
  END IF;

  IF v_effective_from IS NULL THEN
    v_effective_from := (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE;
  END IF;

  UPDATE knowledge_version
  SET editorial_status = 'published',
      published_at = NOW(),
      effective_from = v_effective_from
  WHERE id = p_version_id AND editorial_status = 'approved';

  INSERT INTO moderation_event (version_id, actor_id, action, from_status, to_status, reason_note, occurred_at)
  VALUES (p_version_id, p_publisher_user_id, 'publish', 'approved', 'published', 'Cong bo chinh thuc', NOW());
END;
$$;
