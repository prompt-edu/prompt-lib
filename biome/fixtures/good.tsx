import { Button } from '@tumaet/prompt-ui-components'
import { ArrowLeft, ChevronDown, Save, Trash2 } from 'lucide-react'
import { Avatar } from './avatar'

// None of these may report anything.
export const Good = ({ status, props, secondary }: { status: 'idle'; props: object; secondary: boolean }) => (
  <div>
    <Button status={status}><Save />Save</Button>
    <Button size='icon' aria-label='Delete'><Trash2 /></Button>
    <Button size='icon' variant='ghost-destructive' aria-labelledby='row-1'><Trash2 /></Button>
    <Button size='icon' {...props}><Trash2 /></Button>
    <Button size='icon'><Trash2 /><span className='sr-only'>Delete</span></Button>
    <Button variant='outline' className='w-full text-sm'>Cancel</Button>
    <Button variant='ghost'><Trash2 className='text-muted-foreground' />Remove</Button>
    <Button variant='outline'>More<ChevronDown className='ml-auto' /></Button>
    <Button variant='brand'>Apply now</Button>
    <Button variant={secondary ? 'outline' : 'default'}>Toggle</Button>
    <Button variant='ghost'><Avatar className='h-6 w-6' />Profile</Button>
    <Button variant='outline'><ArrowLeft />Back<ChevronDown /></Button>
    <Button><Save data-testid='animate-spin-target' />Save</Button>
    {/* biome-ignore lint/plugin: selectable card, not an action */}
    <button type='button'>Card</button>
    <Button
      // biome-ignore lint/plugin: on a Button over several lines the comment sits above the attribute
      variant='secondary'
    >
      Legacy
    </Button>
  </div>
)

export const confirm = (id: string) => id.length > 0
export const check = (id: string) => confirm(id)
export const checkRow = () => confirm('row-1')
