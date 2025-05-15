import React from 'react'
import { InvoiceCreationProvider, useInvoiceCreation } from './InvoiceCreationContext'
import { StepOne } from './StepOne'
import { StepTwo } from './StepTwo'
import { StepThree } from './StepThree'
import { StepFour } from './StepFour'
import { Card, CardContent } from '@/components/ui/card'

// Stepper component to show progress
function InvoiceWizardStepper() {
  const { state } = useInvoiceCreation()
  const { currentStep } = state
  
  // Define steps
  const steps = [
    { id: 1, name: 'העלאת חשבונית' },
    { id: 2, name: 'פרטי חשבונית' },
    { id: 3, name: 'תנאי תשלום' },
    { id: 4, name: 'אישור' }
  ]
  
  return (
    <div className="py-4 px-6 border-b">
      <div className="flex items-center justify-between">
        {steps.map((step, i) => (
          <React.Fragment key={step.id}>
            {/* Step Circle */}
            <div className="flex flex-col items-center">
              <div
                className={`h-10 w-10 rounded-full flex items-center justify-center text-sm font-medium ${
                  currentStep >= step.id
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {step.id}
              </div>
              <div className="mt-2 text-sm text-center hidden md:block">
                {step.name}
              </div>
            </div>
            
            {/* Connecting Line */}
            {i < steps.length - 1 && (
              <div 
                className={`w-full h-1 ${
                  currentStep > step.id ? 'bg-primary' : 'bg-muted'
                }`}
              />
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  )
}

// Inner component that uses the context
function InvoiceWizardContent() {
  const { state } = useInvoiceCreation()
  const { currentStep } = state
  
  // Render the current step's content
  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return <StepOne />
      case 2:
        return <StepTwo />
      case 3:
        return <StepThree />
      case 4:
        return <StepFour />
      default:
        return <StepOne />
    }
  }
  
  return (
    <div className="w-full">
      {renderStepContent()}
    </div>
  )
}

// Main wizard component with provider
export function InvoiceCreationWizard() {
  return (
    <InvoiceCreationProvider>
      <Card className="w-full shadow-md">
        <InvoiceWizardStepper />
        <InvoiceWizardContent />
      </Card>
    </InvoiceCreationProvider>
  )
} 