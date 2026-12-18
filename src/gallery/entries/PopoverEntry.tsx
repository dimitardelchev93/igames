import type { GalleryEntry } from '../galleryEntry'
import { PopoverDemo } from '../PopoverDemo'

export const popoverGalleryEntry: GalleryEntry = {
  id: 'popover',
  title: 'Popover',
  summary:
    'A non-modal dialog in the top layer that opens below its trigger button, with its end edge at the end of the trigger and inside the page gutter. The trigger shows the expanded state and the panel takes its name from its title. Escape and a click outside close it, and focus returns to the trigger. A resize or a scroll keeps it at the trigger; it closes when the trigger leaves the layout. It scrolls inside itself when the room below the trigger is short. The button opens it before hydration and with scripts off; an engine without the popover API gets the same behaviour from script. `Popover` draws a trigger and its panel together; `usePopover` and `PopoverPanel` let a row keep its hidden panels after the visible triggers.',
  placements: [
    {
      variant: 'below the trigger, end edge',
      uses: ['Header: wheel, rewards, info centre and account panels'],
    },
  ],
  Examples: PopoverDemo,
}
