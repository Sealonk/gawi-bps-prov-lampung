import React from 'react';
import PropTypes from 'prop-types';
import { Check, ArrowLeft, ArrowRight, FileText, Upload } from 'lucide-react';
import Button from '../../../../components/ui/Button';

/**
 * Indikator progres langkah (stepper header) pada wizard Permohonan Penugasan.
 */
export const PermohonanStepperHeader = ({ steps, currentStep }) => (
  <div className="mb-4">
    <div className="flex items-center justify-between">
      {steps.map((step, index) => {
        const isActive = currentStep === step.id;
        const isCompleted = currentStep > step.id;
        const isLast = index === steps.length - 1;
        return (
          <div key={step.id} className="flex-1 flex items-center">
            <div className="flex flex-col items-center">
              <div
                className={`flex items-center justify-center w-8 h-8 rounded-full text-xs font-semibold ${
                  isActive
                    ? 'bg-primary text-white shadow'
                    : isCompleted
                    ? 'bg-primary text-white'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-400'
                }`}
              >
                {isCompleted ? <Check size={14} /> : step.id}
              </div>
              <div
                className={`mt-2 text-xs font-medium ${
                  isActive || isCompleted ? 'text-primary' : 'text-gray-400'
                }`}
              >
                {step.label}
              </div>
            </div>
            {!isLast && (
              <div
                className={`flex-1 h-0.5 mx-2 ${
                  currentStep > step.id ? 'bg-primary' : 'bg-gray-200 dark:bg-gray-700'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  </div>
);

PermohonanStepperHeader.propTypes = {
  steps: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number.isRequired,
      label: PropTypes.string.isRequired
    })
  ).isRequired,
  currentStep: PropTypes.number.isRequired
};

/**
 * Footer navigasi langkah (Batal, Sebelumnya, Berikutnya, Draft, Submit, Kembali) pada wizard Permohonan.
 */
export const PermohonanStepperFooter = ({
  isReadOnly,
  mode,
  currentStep,
  totalSteps,
  submitting,
  canGoNext,
  onCancel,
  onPrev,
  onNext,
  onSubmitDraft,
  onSubmitFinal,
  onBack
}) => {
  if (!isReadOnly) {
    return (
      <div className="flex justify-between pt-4 border-t border-gray-100 dark:border-gray-700">
        <Button
          type="button"
          variant="outline"
          leftIcon={<ArrowLeft size={16} />}
          onClick={onCancel}
        >
          Batal
        </Button>
        <div className="flex gap-3">
          {currentStep > 1 && currentStep <= totalSteps && (
            <Button
              type="button"
              variant="outline"
              leftIcon={<ArrowLeft size={16} />}
              disabled={submitting}
              onClick={onPrev}
            >
              Sebelumnya
            </Button>
          )}
          {currentStep < totalSteps && (
            <Button
              type="button"
              disabled={submitting || !canGoNext}
              onClick={onNext}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
              rightIcon={<ArrowRight size={16} />}
            >
              Berikutnya
            </Button>
          )}
          {currentStep === totalSteps && (
            <>
              <Button
                type="button"
                variant="outline"
                leftIcon={<FileText size={16} />}
                disabled={submitting}
                onClick={onSubmitDraft}
              >
                Draft
              </Button>
              <Button
                type="button"
                leftIcon={<Upload size={16} />}
                disabled={submitting}
                onClick={onSubmitFinal}
                className="bg-indigo-600 hover:bg-indigo-700 text-white"
              >
                Submit
              </Button>
            </>
          )}
        </div>
      </div>
    );
  }

  if (onBack && mode !== 'verify') {
    return (
      <div className="pt-4 border-t border-gray-100 dark:border-gray-700">
        <Button type="button" variant="outline" leftIcon={<ArrowLeft size={16} />} onClick={onBack}>
          Kembali
        </Button>
      </div>
    );
  }

  return null;
};

PermohonanStepperFooter.propTypes = {
  isReadOnly: PropTypes.bool.isRequired,
  mode: PropTypes.string.isRequired,
  currentStep: PropTypes.number.isRequired,
  totalSteps: PropTypes.number.isRequired,
  submitting: PropTypes.bool.isRequired,
  canGoNext: PropTypes.bool.isRequired,
  onCancel: PropTypes.func.isRequired,
  onPrev: PropTypes.func.isRequired,
  onNext: PropTypes.func.isRequired,
  onSubmitDraft: PropTypes.func.isRequired,
  onSubmitFinal: PropTypes.func.isRequired,
  onBack: PropTypes.func
};
