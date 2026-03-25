CREATE OR REPLACE FUNCTION calcul_moyenne()
RETURNS TRIGGER AS $$
DECLARE
  etu_id INT;
BEGIN
  IF TG_OP = 'DELETE' THEN
    etu_id := OLD."etudiantId";
  ELSE
    etu_id := NEW."etudiantId";
  END IF;

  UPDATE "Etudiant"
  SET moyenne = COALESCE((
    SELECT SUM(n.note * m.coef) / NULLIF(SUM(m.coef), 0)
    FROM "Note" n
    JOIN "Matiere" m ON n."matiereId" = m.id
    WHERE n."etudiantId" = etu_id
  ), 0)
  WHERE id = etu_id;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;




DROP TRIGGER IF EXISTS trigger_moyenne ON "Note";

CREATE TRIGGER trigger_moyenne
AFTER INSERT OR UPDATE OR DELETE ON "Note"
FOR EACH ROW
EXECUTE FUNCTION calcul_moyenne();






CREATE OR REPLACE FUNCTION audit_note()
RETURNS TRIGGER AS $$
DECLARE
  etu_nom TEXT;
  mat_design TEXT;
BEGIN
  IF TG_OP = 'INSERT' THEN
    SELECT nom INTO etu_nom FROM "Etudiant" WHERE id = NEW."etudiantId";
    SELECT design INTO mat_design FROM "Matiere" WHERE id = NEW."matiereId";

    INSERT INTO "AuditNote"(
      operation, date, "etudiantId", nom, matiere, "noteNouveau", utilisateur
    )
    VALUES (
      'INSERT', NOW(), NEW."etudiantId", etu_nom, mat_design, NEW.note, current_user
    );

    RETURN NEW;

  ELSIF TG_OP = 'UPDATE' THEN
    SELECT nom INTO etu_nom FROM "Etudiant" WHERE id = NEW."etudiantId";
    SELECT design INTO mat_design FROM "Matiere" WHERE id = NEW."matiereId";

    INSERT INTO "AuditNote"(
      operation, date, "etudiantId", nom, matiere, "noteAncien", "noteNouveau", utilisateur
    )
    VALUES (
      'UPDATE', NOW(), NEW."etudiantId", etu_nom, mat_design, OLD.note, NEW.note, current_user
    );

    RETURN NEW;

  ELSIF TG_OP = 'DELETE' THEN
    SELECT nom INTO etu_nom FROM "Etudiant" WHERE id = OLD."etudiantId";
    SELECT design INTO mat_design FROM "Matiere" WHERE id = OLD."matiereId";

    INSERT INTO "AuditNote"(
      operation, date, "etudiantId", nom, matiere, "noteAncien", utilisateur
    )
    VALUES (
      'DELETE', NOW(), OLD."etudiantId", etu_nom, mat_design, OLD.note, current_user
    );

    RETURN OLD;
  END IF;
END;
$$ LANGUAGE plpgsql;


DROP TRIGGER IF EXISTS trigger_audit ON "Note";

CREATE TRIGGER trigger_audit
AFTER INSERT OR UPDATE OR DELETE ON "Note"
FOR EACH ROW
EXECUTE FUNCTION audit_note();