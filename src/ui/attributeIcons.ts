import { BookOpen, Compass, Feather, Heart, Shield, Users, type LucideIcon } from 'lucide-react'
import type { AttributeId } from '../domain/attributes'

export const ATTRIBUTE_ICONS: Record<AttributeId, LucideIcon> = {
  int: BookOpen, vit: Heart, dis: Shield, cri: Feather, soc: Users, ind: Compass,
}
