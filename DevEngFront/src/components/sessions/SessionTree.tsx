import React, { useState, useRef, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { SessionTreeNode, buildSessionTree } from "@/lib/treeUtils"; // Adjust path as necessary
import { SessionType } from "@/services/sessionService"; // Adjust path as necessary
import { cn } from "@/lib/utils"; // For conditional class names
import {
  Folder,
  FileText,
  ChevronRight,
  CornerDownRight,
  Trash2,
  Loader2,
  Pencil,
  Check,
  X,
} from "lucide-react"; // Example icons
import { useDeleteSession, useRenameSession } from "@/hooks/use-session";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface SessionTreeProps {
  branchSessions:
    | Omit<SessionType, "branchSessions" | "children">[]
    | undefined;
  currentActiveSessionId: string | undefined;
}

interface SessionTreeItemProps {
  node: SessionTreeNode;
  level: number;
  currentActiveSessionId: string | undefined;
}

const SessionTreeItem: React.FC<SessionTreeItemProps> = ({
  node,
  level,
  currentActiveSessionId,
}) => {
  const hasChildren = node.children && node.children.length > 0;
  const isActive = node.id === currentActiveSessionId;
  const isRoot = level === 0; // root project — protect from deletion-from-tree
  const navigate = useNavigate();
  const deleteSession = useDeleteSession();
  const renameSession = useRenameSession();
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(node.title || "");
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep editValue in sync if the title changes from elsewhere
  useEffect(() => {
    if (!isEditing) setEditValue(node.title || "");
  }, [node.title, isEditing]);

  // Auto-focus and select-all when entering edit mode
  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  // Cap indent so deeply-nested items don't overflow narrow sidebars.
  // 0.75rem per level, capped at 4 levels deep visually.
  const cappedLevel = Math.min(level, 4);
  const itemStyle = {
    paddingLeft: `${cappedLevel * 0.75}rem`,
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDeleteDialogOpen(true);
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setEditValue(node.title || "");
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setEditValue(node.title || "");
    setIsEditing(false);
  };

  const saveEdit = () => {
    const trimmed = editValue.trim();
    if (!trimmed || trimmed === node.title) {
      cancelEdit();
      return;
    }
    renameSession.mutate(
      { sessionId: node.id, title: trimmed },
      {
        onSuccess: () => setIsEditing(false),
        onError: () => cancelEdit(),
      }
    );
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      saveEdit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelEdit();
    }
  };

  const confirmDelete = () => {
    deleteSession.mutate(node.id, {
      onSuccess: () => {
        if (isActive) {
          // If the deleted session was active, navigate to a parent or root
          if (node.parentId) {
            navigate(`/dashboard/projects/${node.parentId}?tab=tasks`);
          } else {
            navigate("/dashboard");
          }
        }
      },
    });
    setIsDeleteDialogOpen(false);
  };

  return (
    <div>
      <div
        className={cn(
          "flex items-center w-full min-w-0 gap-1 group rounded-md my-0.5 transition-colors",
          isActive ? "glass-tabs-t" : "hover:bg-muted/80"
        )}
        style={itemStyle}
      >
        {isEditing ? (
          // Inline rename input — replaces the Link while active
          <div className="flex items-center w-full min-w-0 gap-1 py-1 px-2">
            {level > 0 && (
              <CornerDownRight className="h-3.5 w-3.5 mr-1 text-gray-400 flex-shrink-0" />
            )}
            {hasChildren ? (
              <Folder className="h-4 w-4 mr-2 flex-shrink-0 text-foreground/70" />
            ) : (
              <FileText className="h-4 w-4 mr-2 flex-shrink-0 text-foreground/70" />
            )}
            <Input
              ref={inputRef}
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={saveEdit}
              disabled={renameSession.isPending}
              className="h-7 text-sm min-w-0 flex-1"
              maxLength={120}
            />
            <button
              onMouseDown={(e) => { e.preventDefault(); saveEdit(); }}
              className="p-1 rounded-md hover:bg-primary/10 flex-shrink-0"
              disabled={renameSession.isPending}
              aria-label="Save"
            >
              {renameSession.isPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
              ) : (
                <Check className="h-3.5 w-3.5 text-primary" />
              )}
            </button>
            <button
              onMouseDown={(e) => { e.preventDefault(); cancelEdit(); }}
              className="p-1 rounded-md hover:bg-muted flex-shrink-0"
              disabled={renameSession.isPending}
              aria-label="Cancel"
            >
              <X className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          </div>
        ) : (
          <>
            <Link
              to={`/dashboard/projects/${node.id}?tab=tasks`}
              className={cn(
                "flex items-center py-2 px-2 text-sm flex-1 min-w-0",
                isActive
                  ? "text-primary font-medium"
                  : "text-muted-foreground hover:text-foreground"
              )}
              title={node.title || "Untitled Task"}
            >
              {level > 0 && (
                <CornerDownRight className="h-3.5 w-3.5 mr-1 text-gray-400 flex-shrink-0" />
              )}
              {hasChildren ? (
                <Folder
                  className={cn(
                    "h-4 w-4 mr-2 flex-shrink-0",
                    isActive ? "text-primary" : "text-foreground/70"
                  )}
                />
              ) : (
                <FileText
                  className={cn(
                    "h-4 w-4 mr-2 flex-shrink-0",
                    isActive ? "text-primary" : "text-foreground/70"
                  )}
                />
              )}
              <span className="truncate min-w-0">{node.title || "Untitled Task"}</span>
            </Link>
            <button
              onClick={handleEditClick}
              className="p-1.5 rounded-md hover:bg-primary/10 transition-colors flex-shrink-0"
              aria-label="Rename"
              title="Rename"
            >
              <Pencil className="h-3.5 w-3.5 text-muted-foreground hover:text-primary" />
            </button>
            {!isRoot && (
              <button
                onClick={handleDeleteClick}
                className={cn(
                  "p-1.5 rounded-md hover:bg-destructive/10 transition-colors flex-shrink-0",
                  deleteSession.isPending && "opacity-50 cursor-not-allowed"
                )}
                disabled={deleteSession.isPending}
                aria-label="Delete task"
                title="Delete task"
              >
                {deleteSession.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin text-destructive" />
                ) : (
                  <Trash2 className="h-4 w-4 text-destructive/70 hover:text-destructive" />
                )}
              </button>
            )}
          </>
        )}
      </div>

      {hasChildren && (
        <div>
          {node.children.map((child) => (
            <SessionTreeItem
              key={child.id}
              node={child}
              level={level + 1}
              currentActiveSessionId={currentActiveSessionId}
            />
          ))}
        </div>
      )}

      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Task</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{node.title || "Untitled Task"}"?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

const SessionTree: React.FC<SessionTreeProps> = ({
  branchSessions,
  currentActiveSessionId,
}) => {
  const currentSessionInBranch = branchSessions?.find(
    (s) => s.id === currentActiveSessionId
  );
  const ultimateRootId =
    currentSessionInBranch?.rootId || currentSessionInBranch?.id;
  const sessionTreeRoots = buildSessionTree(branchSessions, ultimateRootId);

  if (!sessionTreeRoots || sessionTreeRoots.length === 0) {
    return (
      <div className="p-4 text-center">
        <p className="text-sm text-muted-foreground">
          No tasks yet. Click <span className="font-medium">New Task</span> at the top of the chat to fork this conversation into a new task.
        </p>
      </div>
    );
  }

  return (
    <div className="px-1 py-1 w-full min-w-0">
      {sessionTreeRoots.map((rootNode) => (
        <SessionTreeItem
          key={rootNode.id}
          node={rootNode}
          level={0}
          currentActiveSessionId={currentActiveSessionId}
        />
      ))}
    </div>
  );
};

export default SessionTree;
