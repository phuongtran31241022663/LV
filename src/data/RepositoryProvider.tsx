import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Repository } from "./Repository";
import { IndexedDbRepository } from "./IndexedDbRepository";

const RepositoryContext = createContext<Repository | null>(null);
const TRASH_RETENTION_MS = 90 * 24 * 60 * 60 * 1000;

export function RepositoryProvider({ children }: { children: ReactNode }) {
  const [repository, setRepository] = useState<Repository | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let opened: Repository | null = null;

    void IndexedDbRepository.open()
      .then(async (next) => {
        opened = next;
        await next.purgeExpired(Date.now() - TRASH_RETENTION_MS);
        if (active) setRepository(next);
        else next.close();
      })
      .catch((reason: unknown) => {
        opened?.close();
        if (!active) return;
        setError(reason instanceof Error ? reason.message : "Không mở được kho dữ liệu cục bộ.");
      });

    return () => {
      active = false;
      opened?.close();
    };
  }, []);

  if (error) {
    return (
      <div className="flex h-dvh items-center justify-center bg-app p-4 text-fg">
        <div className="max-w-md rounded-[8px] border border-alert/40 bg-panel p-5 text-sm">
          <h1 className="font-semibold">Không mở được dữ liệu cục bộ</h1>
          <p className="mt-2 text-fg-muted">{error}</p>
        </div>
      </div>
    );
  }

  if (!repository) {
    return (
      <div className="flex h-dvh items-center justify-center bg-app text-sm text-fg-muted">
        Đang khởi tạo dữ liệu cục bộ...
      </div>
    );
  }

  return <RepositoryContext.Provider value={repository}>{children}</RepositoryContext.Provider>;
}

export function useRepository(): Repository {
  const repository = useContext(RepositoryContext);
  if (!repository) throw new Error("useRepository phải được dùng bên trong RepositoryProvider.");
  return repository;
}
