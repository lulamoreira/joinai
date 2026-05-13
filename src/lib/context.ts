/**
 * Returns the empresa_id / setor_id payload to merge into a row insert so
 * the new row is scoped to the current effective tenant.
 *
 * Pass either the impersonation context (super admin) or the regular profile
 * values. When both are provided and the super admin context is active, the
 * impersonation values win.
 *
 * NULL values are omitted from the returned object so the database default
 * (NULL) is preserved when no tenant is known yet.
 */
export function getInsertContext(input: {
  superAdminContext?: { empresa_id: string | null; setor_id: string | null; ativo: boolean } | null;
  profileEmpresaId?: string | null;
  profileSetorId?: string | null;
}): { empresa_id?: string; setor_id?: string } {
  const { superAdminContext, profileEmpresaId, profileSetorId } = input;
  const empresa =
    superAdminContext?.ativo ? superAdminContext.empresa_id : (profileEmpresaId ?? null);
  const setor =
    superAdminContext?.ativo ? superAdminContext.setor_id : (profileSetorId ?? null);
  const out: { empresa_id?: string; setor_id?: string } = {};
  if (empresa) out.empresa_id = empresa;
  if (setor) out.setor_id = setor;
  return out;
}
