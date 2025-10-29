import { useQuery } from '@tanstack/react-query';
import { teamService } from '../../services/teamService';

interface TeamTagProps {
  userId?: string;
  className?: string;
}

export function TeamTag({ userId, className = '' }: TeamTagProps) {
  const { data: userTeams } = useQuery({
    queryKey: ['userTeams', userId],
    queryFn: () => teamService.getUserTeams(),
    enabled: !!userId,
  });

  // Get the created team's tag (user's primary team)
  const team = userTeams?.createdTeam;

  if (!team) {
    return null;
  }

  return (
    <span
      className={`inline-flex items-center text-gray-300 text-sm ${className}`}
      title={team.name}
    >
      {team.tagNumber === 1 ? (
        `[${team.tag}]`
      ) : (
        <>
          [{team.tag}
          <span className="opacity-40">#{team.tagNumber}</span>]
        </>
      )}
    </span>
  );
}
