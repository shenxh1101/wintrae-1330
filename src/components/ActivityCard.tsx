import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Heart } from 'lucide-react';
import type { Activity } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Tag } from '@/components/ui/Tag';
import { useAppStore } from '@/store';
import { cn } from '@/lib/utils';

interface ActivityCardProps {
  activity: Activity;
  onClick?: () => void;
  delay?: number;
  showFavoriteButton?: boolean;
  isFavorited?: boolean;
  onToggleFavorite?: () => void;
}

function ActivityCard({
  activity,
  onClick,
  delay = 0,
  showFavoriteButton = true,
  isFavorited: isFavoritedProp,
  onToggleFavorite: onToggleFavoriteProp,
}: ActivityCardProps) {
  const navigate = useNavigate();
  const { currentMember, toggleFavorite } = useAppStore();

  const internalIsFavorited = currentMember?.favoriteActivities.includes(activity.id) ?? false;
  const isFavorited = isFavoritedProp ?? internalIsFavorited;

  const isFull = activity.registeredCount >= activity.capacity;
  const remaining = activity.capacity - activity.registeredCount;
  const progress = (activity.registeredCount / activity.capacity) * 100;

  const handleClick = () => {
    onClick?.();
    navigate(`/activity/${activity.id}`);
  };

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleFavoriteProp) {
      onToggleFavoriteProp();
    } else {
      toggleFavorite(activity.id);
    }
  };

  return (
    <div
      onClick={handleClick}
      style={{ animationDelay: `${delay}ms` }}
      className={cn(
        'group cursor-pointer rounded-xl bg-white border border-warm-brown-100 overflow-hidden',
        'transition-all duration-300 ease-out',
        'hover:-translate-y-2 hover:shadow-warm-xl hover:scale-[1.02]',
        'shadow-warm-sm',
        'animate-fade-in-up'
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-t-xl">
        <img
          src={activity.posterUrl}
          alt={activity.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />

        {showFavoriteButton && (
          <button
            onClick={handleFavoriteClick}
            className={cn(
              'absolute top-3 right-3 p-2 rounded-full backdrop-blur-md',
              'transition-all duration-200',
              'hover:scale-110 active:scale-95',
              isFavorited
                ? 'bg-burnt-sienna/90 text-white'
                : 'bg-white/70 text-warm-brown-700 hover:bg-white/90'
            )}
          >
            <Heart className={cn('w-4 h-4', isFavorited && 'fill-current')} />
          </button>
        )}

        <div className="absolute top-3 left-3 flex gap-2">
          <Tag className="!bg-white/90 !text-warm-brown-800 !border-white/50 backdrop-blur-sm">
            {activity.theme}
          </Tag>
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex justify-between items-end">
          {activity.isFree ? (
            <Badge variant="free">免费</Badge>
          ) : (
            <Badge variant="paid">¥{activity.price}</Badge>
          )}
          {isFull && <Badge variant="full">满员</Badge>}
        </div>
      </div>

      <div className="p-5">
        <h3 className="font-serif text-lg font-bold text-warm-brown-800 leading-snug mb-3 line-clamp-2 min-h-[3.5rem]">
          {activity.title}
        </h3>

        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-2 text-sm text-warm-brown-600">
            <Calendar className="w-4 h-4 flex-shrink-0 text-burnt-sienna" />
            <span>
              {activity.date} {activity.time}
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm text-warm-brown-600">
            <MapPin className="w-4 h-4 flex-shrink-0 text-forest-green" />
            <span className="truncate">{activity.location}</span>
          </div>
        </div>

        <div>
          {isFull ? (
            <div className="flex items-center justify-center">
              <Badge variant="full" className="w-full justify-center py-1.5 text-xs">
                已报满
              </Badge>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-warm-brown-600">
                <span>剩余 {remaining}/{activity.capacity} 个名额</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="h-1.5 bg-cream-200 rounded-full overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-500',
                    progress >= 80
                      ? 'bg-burnt-sienna'
                      : progress >= 50
                      ? 'bg-warm-brown'
                      : 'bg-forest-green'
                  )}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export { ActivityCard };
export default ActivityCard;
