-- Chạy một lần trên CSDL đang có dữ liệu (chạy lại không sao). Không xóa hay sửa dòng dữ liệu nào.
-- Văn bản căn cứ: người duyệt/công bố phải khác người nhập, TRỪ Quản trị (PO chốt 02/01/2027).
ALTER TABLE legal_document DROP CONSTRAINT IF EXISTS CK_gds_legal_no_self_approval;
ALTER TABLE legal_document DROP CONSTRAINT IF EXISTS CK_gds_legal_no_self_publish;
CREATE OR REPLACE FUNCTION gds_trg_legal_no_self() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.approved_by = NEW.entered_by AND NOT gds_has_role(NEW.approved_by, ARRAY['admin']) THEN
    PERFORM gds_throw(56160, 'Self-approval forbidden for legal document');
  END IF;
  IF (NEW.published_by = NEW.entered_by OR NEW.published_by = NEW.approved_by)
     AND NOT gds_has_role(NEW.published_by, ARRAY['admin']) THEN
    PERFORM gds_throw(56161, 'Self-publish forbidden for legal document');
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_gds_legal_no_self ON legal_document;
CREATE TRIGGER trg_gds_legal_no_self BEFORE INSERT OR UPDATE OF entered_by, approved_by, published_by ON legal_document
  FOR EACH ROW EXECUTE FUNCTION gds_trg_legal_no_self();
