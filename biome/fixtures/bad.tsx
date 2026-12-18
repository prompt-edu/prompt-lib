import { Button } from '@tumaet/prompt-ui-components'
import { ChevronDown, Loader2, LoaderCircle, RefreshCw, Save, Trash2 } from 'lucide-react'
// Only the local name counts as an own confirm, so the bare call below still reports.
import { confirm as askDialog } from './dialogs'

// Every line with an "expect:" comment must report exactly these rules, all other lines nothing.
export const Bad = ({ saving, cn }: { saving: boolean; cn: (...c: string[]) => string }) => (
  <div>
    <button type='button'>Raw</button> {/* expect: prompt-ui/raw-button */}
    <button type='button' /> {/* expect: prompt-ui/raw-button */}
    <Button variant='secondary'>Secondary</Button> {/* expect: prompt-ui/no-secondary */}
    <Button size='icon'><Trash2 /></Button> {/* expect: prompt-ui/icon-button-label */}
    <Button size='icon' variant='ghost'><Trash2 /></Button> {/* expect: prompt-ui/icon-button-label */}
    <Button><Save className='mr-2 h-4 w-4' />Save</Button> {/* expect: prompt-ui/icon-size */}
    <Button><ChevronDown className={cn('ml-1', 'size-4')} />More</Button> {/* expect: prompt-ui/icon-size */}
    <Button className='bg-red-600 text-white'>Delete</Button> {/* expect: prompt-ui/button-color */}
    <Button className='hover:bg-green-100'>Pass</Button> {/* expect: prompt-ui/button-color */}
    <Button>{saving && <Loader2 className='animate-spin' />}Save</Button> {/* expect: prompt-ui/button-status */}
    <Button>{saving && <Loader2 className='mr-2 h-4 w-4 animate-spin' />}Save</Button> {/* expect: prompt-ui/icon-size prompt-ui/button-status */}
    <Button><Save className='sm:h-4' />Save</Button> {/* expect: prompt-ui/icon-size */}
    <Button><Save className='h-[18px]' />Save</Button> {/* expect: prompt-ui/icon-size */}
    <Button>{saving && <LoaderCircle />}Save</Button> {/* expect: prompt-ui/button-status */}
    <Button><RefreshCw className='animate-spin' />Sync</Button> {/* expect: prompt-ui/button-status */}
    <Button variant='secondary' /> {/* expect: prompt-ui/no-secondary */}
    <Button className='bg-red-600' /> {/* expect: prompt-ui/button-color */}
    <Button size='icon' /> {/* expect: prompt-ui/icon-button-label */}
    <Button size='icon' className='focus:not-sr-only'><Trash2 /></Button> {/* expect: prompt-ui/icon-button-label */}
    <Button><Save className='w-1/2' />Save</Button> {/* expect: prompt-ui/icon-size */}
    <Button><Save className='!h-5 !w-5' />Save</Button> {/* expect: prompt-ui/icon-size */}
    <Button><Save className='size-5!' />Save</Button> {/* expect: prompt-ui/icon-size */}
    <Button><Save className='sm:!mr-2' />Save</Button> {/* expect: prompt-ui/icon-size */}
    <Button size='sm'>Save</Button> {/* expect: prompt-ui/button-size */}
    <Button variant='brand' size='lg' /> {/* expect: prompt-ui/button-size */}
    <Button size={saving ? 'sm' : 'default'}>Save</Button> {/* expect: prompt-ui/button-size */}
    <Button size='sm' className='bg-red-600'>Delete</Button> {/* expect: prompt-ui/button-size prompt-ui/button-color */}
    <Button variant='secondary' className='text-white'>Details</Button> {/* expect: prompt-ui/no-secondary prompt-ui/button-color */}
  </div>
)

export const ask = () => window.confirm('Delete?') // expect: prompt-ui/no-confirm
export const askGlobal = () => globalThis.confirm('Delete?') // expect: prompt-ui/no-confirm
export const askAgain = () => confirm(`Delete ${'all'}?`) // expect: prompt-ui/no-confirm
export const askDialogAgain = () => askDialog('row-1')
