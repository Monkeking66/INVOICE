import React, { createContext, useContext, useReducer, ReactNode } from 'react'
import { DateValue } from 'react-aria-components'
import { today, getLocalTimeZone, CalendarDate } from '@internationalized/date'

// Define types for our invoice form
export interface InvoiceFormState {
  // Step 1 & 2 - PDF upload and Invoice details
  pdfFile: File | null
  recipient: string
  recipientId: string
  phone: string
  email: string
  invoiceNumber: string
  totalWithVat: string
  issueDate: DateValue | null
  dueDate: DateValue | null
  description: string
  clientId: string
  items: { sku: string; desc: string; qty: string; price: string }[]
  
  // Step 3 - Payment terms
  paymentMethod: string
  paymentTerms: string
  reminder1: string
  reminder2: string
  reminder3: string
  
  // Process state
  currentStep: number
  ocrLoading: boolean
  error: string
  success: string
}

// Define action types
type ActionType = 
  | { type: 'SET_PDF_FILE'; payload: File | null }
  | { type: 'SET_INVOICE_DETAILS'; payload: Partial<InvoiceFormState> }
  | { type: 'SET_PAYMENT_TERMS'; payload: Partial<InvoiceFormState> }
  | { type: 'ADD_ITEM' }
  | { type: 'UPDATE_ITEM'; payload: { index: number; item: Partial<InvoiceFormState['items'][0]> } }
  | { type: 'REMOVE_ITEM'; payload: number }
  | { type: 'NEXT_STEP' }
  | { type: 'PREV_STEP' }
  | { type: 'GO_TO_STEP'; payload: number }
  | { type: 'SET_OCR_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string }
  | { type: 'SET_SUCCESS'; payload: string }
  | { type: 'RESET_FORM' }

// Initial state for the form
const initialState: InvoiceFormState = {
  pdfFile: null,
  recipient: '',
  recipientId: '',
  phone: '',
  email: '',
  invoiceNumber: '',
  totalWithVat: '',
  issueDate: today(getLocalTimeZone()),
  dueDate: null,
  description: '',
  clientId: '',
  items: [{ sku: '', desc: '', qty: '1', price: '' }],
  
  paymentMethod: '',
  paymentTerms: '',
  reminder1: '',
  reminder2: '',
  reminder3: '',
  
  currentStep: 1,
  ocrLoading: false,
  error: '',
  success: ''
}

// Reducer function to handle state updates
function invoiceReducer(state: InvoiceFormState, action: ActionType): InvoiceFormState {
  switch (action.type) {
    case 'SET_PDF_FILE':
      return { ...state, pdfFile: action.payload }
    
    case 'SET_INVOICE_DETAILS':
      return { ...state, ...action.payload }
    
    case 'SET_PAYMENT_TERMS':
      return { ...state, ...action.payload }
    
    case 'ADD_ITEM':
      return {
        ...state,
        items: [...state.items, { sku: '', desc: '', qty: '1', price: '' }]
      }
    
    case 'UPDATE_ITEM':
      return {
        ...state,
        items: state.items.map((item, index) =>
          index === action.payload.index
            ? { ...item, ...action.payload.item }
            : item
        )
      }
    
    case 'REMOVE_ITEM':
      return {
        ...state,
        items: state.items.filter((_, index) => index !== action.payload)
      }
    
    case 'NEXT_STEP':
      return {
        ...state,
        currentStep: Math.min(state.currentStep + 1, 4),
        error: ''
      }
    
    case 'PREV_STEP':
      return {
        ...state,
        currentStep: Math.max(state.currentStep - 1, 1),
        error: ''
      }
    
    case 'GO_TO_STEP':
      return {
        ...state,
        currentStep: action.payload,
        error: ''
      }
    
    case 'SET_OCR_LOADING':
      return { ...state, ocrLoading: action.payload }
    
    case 'SET_ERROR':
      return { ...state, error: action.payload }
    
    case 'SET_SUCCESS':
      return { ...state, success: action.payload }
    
    case 'RESET_FORM':
      return initialState
    
    default:
      return state
  }
}

// Create context
interface InvoiceContextType {
  state: InvoiceFormState
  dispatch: React.Dispatch<ActionType>
}

const InvoiceCreationContext = createContext<InvoiceContextType | undefined>(undefined)

// Provider component
export function InvoiceCreationProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(invoiceReducer, initialState)
  
  return (
    <InvoiceCreationContext.Provider value={{ state, dispatch }}>
      {children}
    </InvoiceCreationContext.Provider>
  )
}

// Custom hook to use the invoice context
export function useInvoiceCreation() {
  const context = useContext(InvoiceCreationContext)
  
  if (context === undefined) {
    throw new Error('useInvoiceCreation must be used within an InvoiceCreationProvider')
  }
  
  return context
} 