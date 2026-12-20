"use client";
import type React from "react";
import { useId, useState } from "react";
import type { UserOwnedBusinessResponse } from "@/types";
import { Loader2, Mail, Pencil, Phone, Plus, Trash2, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isEmail } from "@/lib/kosher";
import {
  updateBusinessSupervisor,
  deleteBusinessSupervisor,
  addBusinessSupervisor,
} from "@/app/actions/dashboardAction";

type SupervisorsFormProps = {
  business: UserOwnedBusinessResponse;
  onClose: (refreshData?: boolean, message?: string) => void;
};

type Supervisor = {
  id: string;
  name: string;
  authority: string;
  contact_info: string;
};

export default function SupervisorsForm({ business, onClose }: SupervisorsFormProps) {
  const [supervisors, setSupervisors] = useState<Supervisor[]>([...business.supervisors]);
  const [newSupervisor, setNewSupervisor] = useState<Omit<Supervisor, "id">>({
    name: "",
    authority: "",
    contact_info: "",
  });
  const [editingSupervisor, setEditingSupervisor] = useState<Supervisor | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [loadingStates, setLoadingStates] = useState<{
    adding: boolean;
    editing: string | null;
    deleting: string | null;
  }>({
    adding: false,
    editing: null,
    deleting: null,
  });
  const [error, setError] = useState<string | null>(null);
  const fieldId = useId();

  const handleAddSupervisor = async () => {
    if (!newSupervisor.name || !newSupervisor.authority || !newSupervisor.contact_info) {
      setError("יש למלא את כל השדות");
      return;
    }

    try {
      setLoadingStates((prev) => ({ ...prev, adding: true }));
      setError(null);

      const response = await addBusinessSupervisor({
        business_id: business.business_id,
        supervisor: newSupervisor,
      });

      if (!response.id) throw new Error("Failed to get supervisor ID");
      const addedSupervisor = { ...newSupervisor, id: response.id };
      setSupervisors((prev) => [...prev, addedSupervisor]);
      setNewSupervisor({ name: "", authority: "", contact_info: "" });
      setIsAdding(false);
    } catch (err) {
      console.error("Failed to add supervisor:", err);
      setError(err instanceof Error ? err.message : "שגיאה בהוספת משגיח");
    } finally {
      setLoadingStates((prev) => ({ ...prev, adding: false }));
    }
  };

  const handleUpdateSupervisor = async (supervisor: Supervisor) => {
    if (!supervisor.name || !supervisor.authority || !supervisor.contact_info) {
      setError("יש למלא את כל השדות");
      return;
    }

    try {
      setLoadingStates((prev) => ({ ...prev, editing: supervisor.id }));
      setError(null);

      await updateBusinessSupervisor({
        business_id: business.business_id,
        supervisor: {
          name: supervisor.name,
          authority: supervisor.authority,
          contact_info: supervisor.contact_info,
        },
      });

      setSupervisors((prev) => prev.map((s) => (s.id === supervisor.id ? supervisor : s)));
      setEditingSupervisor(null);
    } catch (err) {
      console.error("Failed to update supervisor:", err);
      setError(err instanceof Error ? err.message : "שגיאה בעדכון פרטי המשגיח");
    } finally {
      setLoadingStates((prev) => ({ ...prev, editing: null }));
    }
  };

  const handleDeleteSupervisor = async (supervisorId: string) => {
    try {
      setLoadingStates((prev) => ({ ...prev, deleting: supervisorId }));
      setError(null);
      await deleteBusinessSupervisor({
        business_id: business.business_id,
        supervisor_id: supervisorId,
      });

      setSupervisors((prev) => prev.filter((s) => s.id !== supervisorId));
    } catch (err) {
      console.error("Failed to delete supervisor:", err);
      setError(err instanceof Error ? err.message : "שגיאה במחיקת משגיח");
    } finally {
      setLoadingStates((prev) => ({ ...prev, deleting: null }));
    }
  };

  const handleEditClick = (supervisor: Supervisor) => {
    setEditingSupervisor({ ...supervisor });
  };

  const handleCancelEdit = () => {
    setEditingSupervisor(null);
    setError(null);
  };

  const handleCancelAdd = () => {
    setIsAdding(false);
    setNewSupervisor({ name: "", authority: "", contact_info: "" });
    setError(null);
  };

  return (
    <div className="space-y-6 text-ink" dir="rtl">
      <section className="space-y-4" aria-labelledby={`${fieldId}-heading`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 id={`${fieldId}-heading`} className="text-sm font-semibold text-ink">
              משגיחי כשרות
            </h3>
            <p className="text-xs text-ink-3">המשגיחים האחראים על הכשרות בעסק ופרטי הקשר שלהם</p>
          </div>
          {!isAdding && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsAdding(true)}
              disabled={!!editingSupervisor}
            >
              <Plus aria-hidden /> הוספת משגיח
            </Button>
          )}
        </div>

        {isAdding && (
          <div
            className="space-y-5 rounded-lg border border-line-strong bg-paper/50 p-4"
            role="group"
            aria-label="הוספת משגיח"
          >
            <div className="space-y-2">
              <Label htmlFor={`${fieldId}-new-name`} className="text-ink">
                שם המשגיח
              </Label>
              <Input
                id={`${fieldId}-new-name`}
                placeholder="הזן את שם המשגיח"
                value={newSupervisor.name}
                onChange={(e) => setNewSupervisor({ ...newSupervisor, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${fieldId}-new-authority`} className="text-ink">
                רשות
              </Label>
              <Input
                id={`${fieldId}-new-authority`}
                placeholder="הזן את שם הרשות"
                value={newSupervisor.authority}
                onChange={(e) => setNewSupervisor({ ...newSupervisor, authority: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${fieldId}-new-contact`} className="text-ink">
                פרטי קשר
              </Label>
              <Input
                id={`${fieldId}-new-contact`}
                dir="ltr"
                placeholder="הזן מספר טלפון"
                className="text-end"
                value={newSupervisor.contact_info}
                onChange={(e) => setNewSupervisor({ ...newSupervisor, contact_info: e.target.value })}
              />
              <p className="text-xs text-ink-3">טלפון או כתובת דוא״ל</p>
            </div>
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCancelAdd}
                disabled={loadingStates.adding}
              >
                ביטול
              </Button>
              <Button type="button" size="sm" onClick={handleAddSupervisor} disabled={loadingStates.adding}>
                {loadingStates.adding ? (
                  <>
                    <Loader2 className="animate-spin" aria-hidden />
                    <span>מוסיף...</span>
                  </>
                ) : (
                  "הוספה"
                )}
              </Button>
            </div>
          </div>
        )}

        {supervisors.length === 0 && !isAdding && (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong px-4 py-8 text-center">
            <UserRound className="h-5 w-5 text-ink-3" aria-hidden />
            <p className="text-sm text-ink-3">עדיין לא נוספו משגיחים לעסק</p>
          </div>
        )}

        {supervisors.length > 0 && (
        <ul className="space-y-3">
          {supervisors.map((supervisor) => (
            <li key={supervisor.id} className="rounded-lg border border-line bg-paper/50 p-4">
                {editingSupervisor?.id === supervisor.id ? (
                  <div className="space-y-5" role="group" aria-label={`עריכת ${supervisor.name}`}>
                    <div className="space-y-2">
                      <Label htmlFor={`${fieldId}-edit-name`} className="text-ink">
                        שם המשגיח
                      </Label>
                      <Input
                        id={`${fieldId}-edit-name`}
                        value={editingSupervisor.name}
                        onChange={(e) =>
                          setEditingSupervisor({
                            ...editingSupervisor,
                            name: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`${fieldId}-edit-authority`} className="text-ink">
                        רשות
                      </Label>
                      <Input
                        id={`${fieldId}-edit-authority`}
                        value={editingSupervisor.authority}
                        onChange={(e) =>
                          setEditingSupervisor({
                            ...editingSupervisor,
                            authority: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor={`${fieldId}-edit-contact`} className="text-ink">
                        פרטי קשר
                      </Label>
                      <Input
                        id={`${fieldId}-edit-contact`}
                        dir="ltr"
                        className="text-end"
                        value={editingSupervisor.contact_info}
                        onChange={(e) =>
                          setEditingSupervisor({
                            ...editingSupervisor,
                            contact_info: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCancelEdit}
                        disabled={loadingStates.editing === supervisor.id}
                      >
                        ביטול
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleUpdateSupervisor(editingSupervisor)}
                        disabled={loadingStates.editing === supervisor.id}
                      >
                        {loadingStates.editing === supervisor.id ? (
                          <>
                            <Loader2 className="animate-spin" aria-hidden />
                            <span>מעדכן...</span>
                          </>
                        ) : (
                          "שמירה"
                        )}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <h4 className="font-medium text-ink">{supervisor.name}</h4>
                      <p className="text-sm text-ink-2">{supervisor.authority}</p>
                      <p className="flex items-center gap-1.5 text-sm text-ink-3">
                        {isEmail(supervisor.contact_info ?? "") ? (
                          <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden />
                        ) : (
                          <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden />
                        )}
                        <span dir="ltr" className="ltr-nums min-w-0 truncate">
                          {supervisor.contact_info}
                        </span>
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEditClick(supervisor)}
                        disabled={!!editingSupervisor || isAdding}
                        aria-label={`עריכת ${supervisor.name}`}
                      >
                        <Pencil aria-hidden />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-ink-3 hover:bg-expired-tint hover:text-expired"
                        onClick={() => handleDeleteSupervisor(supervisor.id)}
                        disabled={loadingStates.deleting === supervisor.id || !!editingSupervisor || isAdding}
                        aria-label={`מחיקת ${supervisor.name}`}
                      >
                        {loadingStates.deleting === supervisor.id ? (
                          <Loader2 className="animate-spin" aria-hidden />
                        ) : (
                          <Trash2 aria-hidden />
                        )}
                      </Button>
                    </div>
                  </div>
                )}
            </li>
          ))}
        </ul>
        )}
      </section>

      {error && (
        <div className="rounded-lg bg-expired-tint px-3 py-2.5 text-sm text-expired" role="alert">
          {error}
        </div>
      )}

      <div className="dialog-actions flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          onClick={() => onClose(true)}
          disabled={Object.values(loadingStates).some(Boolean) || !!editingSupervisor || isAdding}
        >
          סגירה
        </Button>
      </div>
    </div>
  );
}
