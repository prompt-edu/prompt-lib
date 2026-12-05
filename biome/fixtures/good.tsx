import { Button } from '@tumaet/prompt-ui-components'
import { ChevronDown, Save, Trash2 } from 'lucide-react'

// None of these may report anything.
export const Good = ({ status, props }: { status: 'idle'; props: object }) => (
  <div>
    <Button status={status}><Save />Save</Button>
    <Button size='icon' aria-label='Delete'><Trash2 /></Button>
    <Button size='icon-sm' variant='ghost-destructive' aria-labelledby='row-1'><Trash2 /></Button>
    <Button size='icon' {...props}><Trash2 /></Button>
    <Button size='icon-sm'><Trash2 /><span className='sr-only'>Delete</span></Button>
    <Button variant='outline' className='w-full text-sm'>Cancel</Button>
    <Button variant='ghost'><Trash2 className='text-muted-foreground' />Remove</Button>
    <Button variant='outline'>More<ChevronDown className='ml-auto' /></Button>
    <Button variant='brand' size='lg'>Apply now</Button>
    {/* biome-ignore lint/plugin: selectable card, not an action */}
    <button type='button'>Card</button>
  </div>
)
