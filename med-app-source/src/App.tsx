import { useAppState } from '@/hooks/useAppState';
import { useAuth } from '@/hooks/useAuth';
import { AuthView } from '@/components/AuthView';
import { SetupView } from '@/components/SetupView';
import { Dashboard } from '@/components/Dashboard';
import { AlertOverlay } from '@/components/AlertOverlay';

function App() {
  const { user, loading, signOut } = useAuth();
  const {
    state,
    activeAlert,
    completeSetup,
    toggleTheme,
    markTaken,
    snoozeDose,
    dismissAlert,
    addMedication,
    deleteMedication,
    editMedication,
    triggerDemoAlert,
  } = useAppState();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <span className="size-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <AuthView />;
  }

  return (
    <>
      {!state.isSetupComplete ? (
        <SetupView onComplete={completeSetup} />
      ) : (
        <Dashboard
          patientName={state.patientName}
          medications={state.medications}
          theme={state.theme}
          onToggleTheme={toggleTheme}
          onAddMedication={addMedication}
          onDeleteMedication={deleteMedication}
          onEditMedication={editMedication}
          onTriggerDemo={triggerDemoAlert}
          onSignOut={signOut}
        />
      )}

      {activeAlert && (
        <AlertOverlay
          alert={activeAlert}
          onTake={markTaken}
          onSnooze={snoozeDose}
          onDismiss={dismissAlert}
        />
      )}
    </>
  );
}

export default App;
